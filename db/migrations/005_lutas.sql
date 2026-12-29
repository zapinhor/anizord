begin;

-- Campanha: p_stage de 1 a 10. Ranking: p_stage nulo, com adversário de troféus parecidos.
create function public.start_fight(p_stage integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn(); v_mine jsonb; v_theirs jsonb; v_other uuid; v_name text;
  v_my_trophies integer; v_other_trophies integer; v_chance numeric; v_win integer := 0; v_loss integer := 0;
  v_seed integer := floor(random() * 2147483647)::integer; v_id uuid; v_npc integer := p_stage;
begin
  v_mine := game.snapshot(v_me);
  if v_mine is null then perform game.fail('robo-incompleto'); end if;
  -- Luta largada no meio conta como derrota: os troféus já saíram.
  update game.fight set status = 'derrota' where player = v_me and status = 'aberta';

  if p_stage is not null then
    select robot, name into v_theirs, v_name from game.npc where stage = p_stage;
    if v_theirs is null or (p_stage > 1 and not exists (
      select 1 from game.campaign where player = v_me and stage = p_stage - 1)) then
      perform game.fail('fase-bloqueada');
    end if;
  else
    select trophies into v_my_trophies from game.player where id = v_me;
    select near.id, near.name, near.trophies into v_other, v_name, v_other_trophies from (
      select p.id, p.name, p.trophies from game.player p
      where p.id <> v_me and (select count(*) from game.robot_slot s where s.player = p.id) = 5
      order by abs(p.trophies - v_my_trophies) limit 10
    ) near order by random() limit 1;
    v_theirs := game.snapshot(v_other);
    if v_theirs is null then
      v_other := null;
      select near.robot, near.name, near.trophies, near.stage into v_theirs, v_name, v_other_trophies, v_npc from (
        select * from game.npc order by abs(trophies - v_my_trophies) limit 3
      ) near order by random() limit 1;
    end if;
    v_chance := 1 / (1 + power(10::numeric, (v_other_trophies - v_my_trophies) / 400.0));
    v_win := greatest(1, round(32 * (1 - v_chance)))::integer;
    v_loss := least(v_my_trophies, greatest(1, round(32 * v_chance))::integer);
    update game.player set trophies = trophies - v_loss, losses = losses + 1 where id = v_me;
  end if;

  insert into game.fight (player, opponent, stage, seed, version, robot_a, robot_b, loss_delta, win_delta, cycle)
    values (v_me, v_other, p_stage, v_seed, game.rule_of('battleVersion'), v_mine, v_theirs, v_loss, v_win, game.current_cycle())
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'seed', v_seed, 'stage', p_stage, 'version', game.rule_of('battleVersion'),
    'mine', v_mine, 'theirs', v_theirs, 'npc', v_npc, 'opponent', v_name, 'opponentTrophies', v_other_trophies);
end $$;

-- O navegador calcula a luta com os robôs e a semente sorteados aqui. Cada luta
-- fica guardada, e "npm run db:audit" refaz todas para achar resultado falso.
create function public.finish_fight(p_fight uuid, p_won boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn(); v_fight game.fight; v_coins integer := 0; v_trophies integer := 0;
  v_item uuid; v_wins integer;
begin
  select * into v_fight from game.fight where id = p_fight and player = v_me for update;
  if not found or v_fight.status <> 'aberta' or p_won is null then perform game.fail('luta-encerrada'); end if;

  if v_fight.stage is not null then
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
        set trophies = trophies + v_fight.loss_delta + v_fight.win_delta, wins = wins + 1, losses = losses - 1
        where id = v_me;
    end if;
    if (select count(*) from game.fight where player = v_me and cycle = v_fight.cycle and coins > 0 and stage is null)
       < game.rule_of('paidFightsPerCycle') then
      v_coins := game.rule_of(case when p_won then 'winCoins' else 'loseCoins' end);
      if p_won then
        update game.player set pilot_wins = pilot_wins + 1 where id = v_me returning pilot_wins into v_wins;
        if v_wins >= game.rule_of('winsPerPilot') then
          update game.player set pilot_wins = 0 where id = v_me;
          v_item := game.give_item(v_me, 'piloto', game.draw_pilot(null), 1, true);
        end if;
      end if;
    end if;
  end if;

  update game.fight set status = case when p_won then 'vitoria' else 'derrota' end, coins = v_coins where id = p_fight;
  update game.player set coins = coins + v_coins where id = v_me;
  return jsonb_build_object('coins', v_coins, 'trophies', v_trophies,
    'items', case when v_item is null then '[]'::jsonb else game.items_json(array[v_item]) end);
end $$;

create function public.get_ranking() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return jsonb_build_object(
    'players', (select coalesce(jsonb_agg(jsonb_build_object(
        'position', top.position, 'name', top.name, 'trophies', top.trophies, 'wins', top.wins,
        'losses', top.losses, 'mine', top.id = v_me, 'robot', game.snapshot(top.id)) order by top.position), '[]'::jsonb)
      from (select p.*, row_number() over (order by p.trophies desc, p.wins desc, p.created_at) as position
            from game.player p order by position limit 50) top),
    'position', (select count(*) + 1 from game.player p, game.player me where me.id = v_me and p.trophies > me.trophies),
    'feed', (select coalesce(jsonb_agg(jsonb_build_object('kind', f.kind, 'player', f.player, 'data', f.data,
        'at', extract(epoch from f.created_at)) order by f.id desc), '[]'::jsonb)
      from (select * from game.feed order by id desc limit 30) f));
end $$;

-- Robô e itens que outro jogador pode trocar.
create function public.view_player(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_other game.player;
begin
  perform game.session_user_id();
  select * into v_other from game.player where lower(name) = lower(btrim(p_name));
  if not found then perform game.fail('sem-jogador'); end if;
  return jsonb_build_object('name', v_other.name, 'trophies', v_other.trophies, 'robot', game.snapshot(v_other.id),
    'items', (select coalesce(jsonb_agg(game.item_json(i::game.item)), '[]'::jsonb) from (
      select mine.* from game.item mine
      where mine.owner = v_other.id and not mine.bound and mine.auction_id is null
        and not exists (select 1 from game.robot_slot s where mine.id in (s.pilot_item, s.part_item))
      order by mine.kind desc, mine.level desc, mine.ref limit 300) i));
end $$;

commit;
