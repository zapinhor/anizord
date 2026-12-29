-- Kits e prestígio no que já existia: retrato do robô, renda, lutas, campeonato, medalhas, ranking e estado.
begin;

-- Peça melhorada por kit e bônus de prestígio vão no retrato.
create or replace function game.snapshot(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when count(*) = 5 then jsonb_build_object(
    'name', (select robot_name from game.player where id = p_player),
    'slots', jsonb_object_agg(s.slot, jsonb_strip_nulls(jsonb_build_object(
      'pilot', pilot.ref::integer, 'pilotLevel', pilot.level,
      'part', part.ref, 'partLevel', part.level, 'partEdition', part.edition, 'partTune', nullif(part.tune, 0),
      'weapon', weapon.ref, 'weaponLevel', weapon.level, 'weaponEdition', weapon.edition, 'weaponTune', nullif(weapon.tune, 0))))) || game.boost_of(p_player)
  end
  from game.robot_slot s
  join game.item pilot on pilot.id = s.pilot_item
  join game.item part on part.id = s.part_item
  left join game.item weapon on weapon.id = s.weapon_item
  where s.player = p_player
$$;

create or replace function game.income_of(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  select round((coalesce(sum(best.coins), 0) + game.bonus_of(p_player)) * game.perk_factor(p_player, 'renda'))::integer
  from (
    select max(case
      when edition.id is not null then case item.kind when 'piloto' then edition.pilot_coins else edition.part_coins end
      else income.coins * case when item.special then game.rule_of('specialIncome') else 1 end
    end) as coins
    from game.item
    left join game.edition on edition.id = item.edition
    left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref
    left join game.weapon on item.kind = 'arma' and weapon.ref = item.ref
    left join game.income on income.kind = item.kind
      and income.level = item.level
      and income.rarity = coalesce(pilot.rarity, weapon.rarity, 'peca')
    where item.owner = p_player and item.kind <> 'coringa'
    group by item.kind, item.ref, item.edition
  ) best
$$;

-- Quem recomeçou já venceu a campanha inteira.
create or replace function game.medal_stats(p_player uuid) returns table (stat text, value bigint)
language sql stable set search_path = '' as $$
  with cards as (
    select kind, ref, max(level) as level from game.item where owner = p_player and kind <> 'coringa' group by kind, ref
  )
  select 'cartas', count(*) from cards
  union all select 'lendarios', count(*) from cards join game.pilot on cards.kind = 'piloto' and pilot.id::text = cards.ref where pilot.rarity = 'lendario'
  union all select 'maximo', count(*) from cards where level = 5
  union all select 'especiais', count(distinct edition) from game.item where owner = p_player and edition is not null
  union all select 'sets', count(*) from (
    select 1 from cards join game.part on cards.kind = 'peca' and part.ref = cards.ref group by part.set_id having count(*) = 5) whole
  union all select 'animes', count(*) from (
    select 1 from cards join game.pilot on cards.kind = 'piloto' and pilot.id::text = cards.ref and pilot.active
    group by pilot.anime_id
    having count(*) = (select count(*) from game.pilot every where every.active and every.anime_id = pilot.anime_id)) whole
  union all select 'pacotes', packs_opened from game.player where id = p_player
  union all select 'vitorias', wins from game.player where id = p_player
  union all select 'campanha', case when prestige > 0 then (select count(*) from game.npc) else (select count(*) from game.campaign where player = p_player) end from game.player where id = p_player
  union all select 'prestigio', prestige from game.player where id = p_player
  union all select 'trocas', count(*) from game.offer where status = 'aceita' and p_player in (sender, receiver)
  union all select 'vendas', count(*) from game.auction where status = 'vendido' and seller = p_player
  union all select 'compras', count(*) from game.auction where status = 'vendido' and high_bidder = p_player
$$;

create or replace function public.get_ranking() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return (
    with placed as (
      select p.*, row_number() over (order by p.trophies desc, p.wins desc, p.created_at) as position from game.player p
    ), mine as (select position from placed where id = v_me),
    shown as (
      select placed.*, jsonb_build_object(
        'position', position, 'name', name, 'trophies', trophies, 'wins', wins, 'losses', losses,
        'mine', id = v_me, 'look', look, 'prestige', prestige, 'robot', game.snapshot(id)) as row
      from placed where position <= 50 or position between (select position from mine) - 2 and (select position from mine) + 2
    )
    select jsonb_build_object(
      'players', (select coalesce(jsonb_agg(row order by position), '[]'::jsonb) from shown where position <= 50),
      'near', (select coalesce(jsonb_agg(row order by position), '[]'::jsonb) from shown
               where position between (select position from mine) - 2 and (select position from mine) + 2),
      'position', (select position from mine),
      'feed', public.get_feed()));
end $$;

create or replace function public.start_fight(p_stage integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn(); v_mine jsonb; v_theirs jsonb; v_name text; v_rival game.rival; v_shown jsonb;
  v_my_trophies integer; v_other_trophies integer; v_chance numeric; v_win integer := 0; v_loss integer := 0; v_streak integer := 0;
  v_seed integer := floor(random() * 2147483647)::integer; v_id uuid; v_npc integer := p_stage;
begin
  v_mine := game.snapshot(v_me);
  if v_mine is null then perform game.fail('robo-incompleto'); end if;
  perform game.drop_fights(v_me);

  if p_stage is not null then
    select robot, name into v_theirs, v_name from game.npc where stage = p_stage;
    if v_theirs is null or (p_stage > 1 and not exists (
      select 1 from game.campaign where player = v_me and stage = p_stage - 1)) then
      perform game.fail('fase-bloqueada');
    end if;
    v_theirs := v_theirs || game.rival_boost(v_me);
  else
    v_rival := game.rival_of(v_me);
    v_shown := game.rival_json(v_rival);
    v_theirs := v_shown -> 'robot'; v_name := v_shown ->> 'name'; v_npc := v_rival.stage;
    v_other_trophies := (v_shown ->> 'trophies')::integer;
    delete from game.rival where player = v_me;
    select trophies, streak into v_my_trophies, v_streak from game.player where id = v_me;
    v_chance := 1 / (1 + power(10::numeric, (v_other_trophies - v_my_trophies) / 400.0));
    v_win := greatest(1, round(32 * (1 - v_chance)))::integer;
    v_loss := least(v_my_trophies, greatest(1, round(32 * v_chance))::integer);
    update game.player set trophies = trophies - v_loss, losses = losses + 1, streak = 0 where id = v_me;
  end if;

  insert into game.fight (player, opponent, stage, seed, version, robot_a, robot_b, loss_delta, win_delta, cycle, streak)
    values (v_me, v_rival.opponent, p_stage, v_seed, game.rule_of('battleVersion'), v_mine, v_theirs, v_loss, v_win, game.current_cycle(), v_streak)
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'seed', v_seed, 'stage', p_stage, 'version', game.rule_of('battleVersion'),
    'mine', v_mine, 'theirs', v_theirs, 'npc', v_npc, 'opponent', v_name, 'opponentTrophies', v_other_trophies);
end $$;

create or replace function game.finish_cup(p_fight game.fight, p_won boolean) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_cup game.cup := game.cup_of(p_fight.player); v_league game.cup_league; v_prize jsonb;
  v_run integer := p_fight.streak + case when p_won then 1 else 0 end; v_over boolean := true; v_new boolean := false;
begin
  select * into v_league from game.cup_league where league = p_fight.cup;
  -- Se a temporada virou no meio da luta, as moedas valem e a sequência não.
  if p_won and v_cup.league = p_fight.cup then
    if v_run < v_league.rounds then
      update game.cup set run = v_run, best = greatest(best, v_run) where player = p_fight.player;
      v_over := false;
    else
      -- Passou da liga. Na última, vira campeão, e o prêmio sai uma vez por temporada.
      v_new := not v_cup.champion;
      if exists (select 1 from game.cup_league where league = v_cup.league + 1) then
        update game.cup set league = league + 1, run = 0, best = 0 where player = p_fight.player;
      else
        update game.cup set champion = true, run = 0, best = v_run where player = p_fight.player;
      end if;
    end if;
  end if;
  if v_new then
    for v_prize in select value from jsonb_array_elements(v_league.prize) loop
      if v_prize ->> 'kind' = 'coringa' then
        for i in 1..(v_prize ->> 'count')::integer loop
          perform game.give_item(p_fight.player, 'coringa', v_prize ->> 'pack', 1, false);
        end loop;
      elsif v_prize ->> 'kind' = 'kit' then
        perform game.add_kit(p_fight.player, v_prize ->> 'pack', (v_prize ->> 'count')::integer);
      else
        perform game.add_stock(p_fight.player, v_prize ->> 'kind', v_prize ->> 'pack', (v_prize ->> 'count')::integer);
      end if;
    end loop;
    perform game.announce('campeonato', p_fight.player, jsonb_build_object('league', v_league.league));
  end if;
  return jsonb_build_object('coins', case when p_won then v_league.coins else 0 end, 'league', v_league.league, 'run', v_run,
    'rounds', v_league.rounds, 'over', v_over, 'promoted', v_new, 'prize', case when v_new then v_league.prize else '[]'::jsonb end);
end $$;

create or replace function public.finish_fight(p_fight uuid, p_won boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn(); v_fight game.fight; v_coins integer := 0; v_trophies integer := 0;
  v_item uuid; v_wins integer; v_player game.player; v_more jsonb := '{}'::jsonb;
begin
  select * into v_fight from game.fight where id = p_fight and player = v_me for update;
  if not found or v_fight.status <> 'aberta' or p_won is null then perform game.fail('luta-encerrada'); end if;

  if v_fight.cup is not null then
    v_more := jsonb_build_object('cup', game.finish_cup(v_fight, p_won));
    v_coins := (v_more -> 'cup' ->> 'coins')::integer;
  elsif v_fight.stage is not null then
    if p_won then
      insert into game.campaign (player, stage) values (v_me, v_fight.stage) on conflict do nothing;
      if found then
        v_coins := game.rule_of('campaignBaseCoins') + game.rule_of('campaignStepCoins') * (v_fight.stage - 1);
        perform game.add_kit(v_me, game.stage_kit(v_fight.stage), 1);
        v_more := jsonb_build_object('kit', game.stage_kit(v_fight.stage));
      end if;
    end if;
  else
    v_trophies := case when p_won then v_fight.win_delta else -v_fight.loss_delta end;
    if p_won then
      update game.player
        set trophies = trophies + v_fight.loss_delta + v_fight.win_delta, wins = wins + 1, losses = losses - 1,
            streak = v_fight.streak + 1, best_streak = greatest(best_streak, v_fight.streak + 1)
        where id = v_me;
      if (v_fight.streak + 1) % game.rule_of('winsPerCrown') = 0 then
        update game.player set crowns = crowns + 1 where id = v_me and crowns < game.rule_of('maxCrowns');
        if found then v_more := jsonb_build_object('crown', true); end if;
      end if;
    end if;
    if game.paid_fights(v_me, v_fight.cycle) < game.rule_of('paidFightsPerCycle') then
      v_coins := game.rule_of(case when p_won then 'winCoins' else 'loseCoins' end);
      if p_won then
        update game.player set pilot_wins = pilot_wins + 1 where id = v_me returning pilot_wins into v_wins;
        if v_wins >= game.rule_of('winsPerPilot') then
          update game.player set pilot_wins = 0 where id = v_me;
          v_item := game.give_prize_pilot(v_me);
        end if;
      end if;
    end if;
  end if;
  if not p_won then perform game.reward_defense(v_fight); end if;

  v_coins := round(v_coins * game.perk_factor(v_me, 'premio'))::integer;
  update game.fight set status = case when p_won then 'vitoria' else 'derrota' end, coins = v_coins where id = p_fight;
  update game.player set coins = coins + v_coins where id = v_me returning * into v_player;
  return jsonb_build_object('coins', v_coins, 'trophies', v_trophies, 'streak', v_player.streak,
    'items', case when v_item is null then '[]'::jsonb else game.items_json(array[v_item]) end) || v_more;
end $$;

create or replace function public.get_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_player game.player; v_cycle bigint;
begin
  perform game.close_auctions();
  if not exists (select 1 from game.player where id = v_me) then return null; end if;
  perform game.begin_turn();
  perform game.collect_defense(v_me);
  perform game.check_medals(v_me);
  perform game.close_proposals();
  select * into v_player from game.player where id = v_me;
  v_cycle := game.current_cycle();
  return jsonb_build_object(
    'now', extract(epoch from game.clock()),
    'nextCycleAt', (v_cycle + 1) * game.rule_of('cycleSeconds'),
    'player', jsonb_build_object(
      'name', v_player.name, 'coins', v_player.coins, 'pending', v_player.pending,
      'income', game.income_of(v_me), 'boxes', v_player.boxes, 'pity', v_player.pity, 'trophies', v_player.trophies,
      'wins', v_player.wins, 'losses', v_player.losses, 'pilotWins', v_player.pilot_wins,
      'streak', v_player.streak, 'bestStreak', v_player.best_streak, 'crowns', v_player.crowns,
      'paidFightsLeft', greatest(0, game.rule_of('paidFightsPerCycle') - game.paid_fights(v_me, v_cycle))),
    'defense', (select jsonb_build_object('count', count(*), 'coins', coalesce(sum(defense_coins), 0))
                from game.fight where opponent = v_me and cycle = v_cycle and defense_coins > 0),
    'cupRunsLeft', greatest(0, game.rule_of('cupRunsPerDay') - coalesce((select used from game.cup where player = v_me and day = game.cup_day()), 0)),
    'guessesLeft', game.guesses_left(v_me),
    'prestige', game.prestige_json(v_me),
    'kits', (select coalesce(jsonb_object_agg(kit, count), '{}'::jsonb) from game.kit_stock where player = v_me and count > 0),
    'kitsLeft', game.kits_left(v_me),
    'items', (select coalesce(jsonb_agg(game.item_json(item) order by item.created_at desc, item.id), '[]'::jsonb)
              from game.item where owner = v_me),
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'pack', pack, 'count', count) order by kind, pack), '[]'::jsonb)
              from game.stock where player = v_me),
    'robot', jsonb_build_object('name', v_player.robot_name, 'slots', (
      select coalesce(jsonb_object_agg(slot, jsonb_strip_nulls(jsonb_build_object('pilot', pilot_item, 'part', part_item, 'weapon', weapon_item))), '{}'::jsonb)
      from game.robot_slot where player = v_me)),
    'campaign', (select coalesce(jsonb_agg(stage order by stage), '[]'::jsonb) from game.campaign where player = v_me),
    'offersWaiting', (select count(*) from game.offer where receiver = v_me and status = 'aberta' and expires_at > game.clock()),
    'notices', (select count(*) from game.notice where player = v_me and not read),
    'social', (select count(*) from game.message where receiver = v_me and not read)
      + (select count(*) from game.friend where receiver = v_me and not accepted),
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'ref', ref) order by created_at), '[]'::jsonb)
               from game.wish where player = v_me),
    'gigs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'job', job, 'level', level,
               'endsAt', extract(epoch from ends_at)) order by created_at), '[]'::jsonb)
             from game.gig where player = v_me and status = 'ativo'),
    'committee', (select count(*) from game.proposal p where p.status = 'aberta'
      and not exists (select 1 from game.proposal_vote v where v.proposal = p.id and v.player = v_me)),
    'posts', (select coalesce(jsonb_agg(jsonb_build_object('post', post.id, 'level', stage.level, 'points', stage.points,
        'goal', game.post_goal(post.goal, stage.level), 'rate', game.post_rate(v_me, post.id, stage.level),
        'crew', (select coalesce(jsonb_object_agg(item.post_slot, item.id), '{}'::jsonb) from game.item where item.owner = v_me and item.post = post.id)) order by post.goal, post.id), '[]'::jsonb)
      from game.post
      left join game.post_progress mine on mine.player = v_me and mine.post = post.id
      cross join lateral (select coalesce(mine.level, 1)::integer as level, coalesce(mine.points, 0) as points) stage));
end $$;

revoke execute on all functions in schema game from public;

commit;
