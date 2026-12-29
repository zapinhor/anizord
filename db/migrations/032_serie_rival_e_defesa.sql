-- Série de vitórias com coroa, rival à mostra antes da luta (dá para trocar) e moedas para o robô que defende.
begin;

alter table game.player
  add column streak integer not null default 0 check (streak >= 0),
  add column best_streak integer not null default 0 check (best_streak >= 0),
  add column crowns integer not null default 0 check (crowns >= 0);

-- streak: vitórias seguidas que o jogador tinha quando a luta começou. cup: liga do campeonato.
alter table game.fight
  add column streak integer not null default 0,
  add column cup integer,
  add column defense_coins integer not null default 0,
  add column defense_paid boolean not null default false;
create index fight_defense on game.fight (opponent) where defense_coins > 0 and not defense_paid;

create table game.rival (
  player uuid primary key references game.player (id),
  opponent uuid references game.player (id),
  stage integer references game.npc (stage),
  check ((opponent is null) <> (stage is null))
);
alter table game.rival enable row level security;

-- Sorteia o próximo rival entre jogadores e robôs do jogo de troféus parecidos. Evita repetir o atual, se houver outro.
create function game.draw_rival(p_player uuid) returns game.rival
language plpgsql set search_path = '' as $$
declare v_trophies integer; v_now game.rival; v_new game.rival;
begin
  select trophies into v_trophies from game.player where id = p_player;
  select * into v_now from game.rival where player = p_player;
  select p_player, pool.opponent, pool.stage into v_new from (
    (select p.id as opponent, null::integer as stage, 3 as weight from game.player p
      where p.id <> p_player and (select count(*) from game.robot_slot s where s.player = p.id) = 5
      order by abs(p.trophies - v_trophies) limit 10)
    union all
    (select null, npc.stage, 1 from game.npc order by abs(npc.trophies - v_trophies) limit 3)
  ) pool
  order by (pool.opponent is not distinct from v_now.opponent and pool.stage is not distinct from v_now.stage),
           -ln(1 - random()) / pool.weight
  limit 1;
  insert into game.rival values (v_new.player, v_new.opponent, v_new.stage)
    on conflict (player) do update set opponent = excluded.opponent, stage = excluded.stage;
  return v_new;
end $$;

-- O rival guardado, ou um novo se não houver ou se ele desmontou o robô.
create function game.rival_of(p_player uuid) returns game.rival
language plpgsql set search_path = '' as $$
declare v_rival game.rival;
begin
  select * into v_rival from game.rival where player = p_player;
  if not found or (v_rival.opponent is not null and game.snapshot(v_rival.opponent) is null) then
    v_rival := game.draw_rival(p_player);
  end if;
  return v_rival;
end $$;

create function game.rival_json(p_rival game.rival) returns jsonb
language sql stable set search_path = '' as $$
  select case when p_rival.opponent is not null
    then (select jsonb_build_object('name', p.name, 'npc', null, 'trophies', p.trophies, 'robot', game.snapshot(p.id)) from game.player p where p.id = p_rival.opponent)
    else (select jsonb_build_object('name', n.name, 'npc', n.stage, 'trophies', n.trophies, 'robot', n.robot) from game.npc n where n.stage = p_rival.stage)
  end
$$;

create function public.get_rival() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  return game.rival_json(game.rival_of(v_me));
end $$;

create function public.skip_rival() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  perform game.pay(v_me, game.rule_of('skipPrice'));
  return game.rival_json(game.draw_rival(v_me));
end $$;

-- Luta largada no meio conta como derrota: troféus e série já ficaram como se tivesse perdido.
create function game.drop_fights(p_player uuid) returns void
language sql set search_path = '' as $$
  update game.fight set status = 'derrota' where player = p_player and status = 'aberta'
$$;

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

-- Lutas de ranking que já pagaram neste ciclo.
create function game.paid_fights(p_player uuid, p_cycle bigint) returns integer
language sql stable set search_path = '' as $$
  select count(*)::integer from game.fight where player = p_player and cycle = p_cycle and coins > 0 and stage is null and cup is null
$$;

-- Com coroa, o piloto de prêmio nunca é comum.
create function game.give_prize_pilot(p_player uuid) returns uuid
language plpgsql set search_path = '' as $$
declare v_ref text := game.draw_pilot(null); v_crowned boolean;
begin
  update game.player set crowns = crowns - 1 where id = p_player and crowns > 0 returning true into v_crowned;
  if v_crowned then
    select id::text into v_ref from (
      select id, weight::float8 / count(*) over (partition by rarity) as share from game.pilot where active and rarity <> 'comum'
    ) pool order by -ln(1 - random()) / share limit 1;
  end if;
  return game.give_item(p_player, 'piloto', v_ref, 1, true);
end $$;

-- O robô de quem defendeu ganha moedas. Elas entram na conta quando o dono abrir o jogo,
-- porque trancar os dois jogadores aqui poderia travar duas lutas cruzadas.
create function game.reward_defense(p_fight game.fight) returns void
language sql set search_path = '' as $$
  update game.fight set defense_coins = game.rule_of('defenseCoins')
    where id = p_fight.id and opponent is not null
      and (select count(*) from game.fight other where other.opponent = p_fight.opponent and other.cycle = p_fight.cycle and other.defense_coins > 0)
        < game.rule_of('paidDefensesPerCycle')
$$;

create function game.collect_defense(p_player uuid) returns void
language sql set search_path = '' as $$
  with paid as (
    update game.fight set defense_paid = true where opponent = p_player and defense_coins > 0 and not defense_paid returning defense_coins
  )
  update game.player set coins = coins + (select sum(defense_coins) from paid)
    where id = p_player and exists (select 1 from paid)
$$;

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

  update game.fight set status = case when p_won then 'vitoria' else 'derrota' end, coins = v_coins where id = p_fight;
  update game.player set coins = coins + v_coins where id = v_me returning * into v_player;
  return jsonb_build_object('coins', v_coins, 'trophies', v_trophies, 'streak', v_player.streak,
    'items', case when v_item is null then '[]'::jsonb else game.items_json(array[v_item]) end) || v_more;
end $$;

revoke execute on all functions in schema game from public;
revoke execute on function public.get_rival(), public.skip_rival() from public, anonymous, authenticated;
grant execute on function public.get_rival(), public.skip_rival() to authenticated;

commit;
