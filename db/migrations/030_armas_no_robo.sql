-- As armas se prendem nas mãos, nas costas e na base. Robô sem arma continua valendo.
begin;

alter table game.robot_slot add column weapon_item uuid unique references game.item (id);
alter table game.robot_slot add constraint robot_slot_weapon_check check (weapon_item is null or slot <> 'tronco');

-- Uma comum em cada encaixe vazio, presa ao dono. As comuns cabem juntas em qualquer robô.
create function game.arm_robot(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare v_slot record; v_ref text;
begin
  for v_slot in
    select s.slot, case s.slot when 'cabeca' then 'costas' when 'pernas' then 'base' else 'mao' end as mount
    from game.robot_slot s where s.player = p_player and s.slot <> 'tronco' and s.weapon_item is null order by s.slot
  loop
    select ref into v_ref from game.weapon
      where active and rarity = 'comum' and mount = v_slot.mount
        and ref not in (select item.ref from game.robot_slot s join game.item on item.id = s.weapon_item where s.player = p_player)
      order by random() limit 1;
    if v_ref is null then continue; end if;
    update game.robot_slot set weapon_item = game.give_item(p_player, 'arma', v_ref, 1, true)
      where player = p_player and slot = v_slot.slot;
  end loop;
end $$;

create or replace function game.is_busy(p_item game.item) returns boolean
language sql stable set search_path = '' as $$
  select p_item.auction_id is not null or p_item.gig_id is not null or p_item.post is not null
    or exists (select 1 from game.robot_slot s where p_item.id in (s.pilot_item, s.part_item, s.weapon_item))
$$;

create or replace function game.snapshot(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when count(*) = 5 then jsonb_build_object(
    'name', (select robot_name from game.player where id = p_player),
    'slots', jsonb_object_agg(s.slot, jsonb_strip_nulls(jsonb_build_object(
      'pilot', pilot.ref::integer, 'pilotLevel', pilot.level,
      'part', part.ref, 'partLevel', part.level, 'partEdition', part.edition,
      'weapon', weapon.ref, 'weaponLevel', weapon.level, 'weaponEdition', weapon.edition))))
  end
  from game.robot_slot s
  join game.item pilot on pilot.id = s.pilot_item
  join game.item part on part.id = s.part_item
  left join game.item weapon on weapon.id = s.weapon_item
  where s.player = p_player
$$;

-- p_slots: por encaixe, piloto, peça e, menos no tronco, uma arma opcional.
create or replace function public.save_robot(p_name text, p_slots jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_ok integer; v_pilots integer; v_cost integer; v_limit integer; v_worn integer; v_armed integer; v_load integer;
begin
  if p_name is null or btrim(p_name) !~ '^[A-Za-z0-9À-ÖØ-öø-ÿ .''-]{2,24}$' then perform game.fail('nome-invalido'); end if;
  if p_slots is null or jsonb_typeof(p_slots) <> 'object' then perform game.fail('robo-incompleto'); end if;

  delete from game.robot_slot where player = v_me;
  begin
    insert into game.robot_slot (player, slot, pilot_item, part_item, weapon_item)
    select v_me, entry.key, (entry.value ->> 'pilot')::uuid, (entry.value ->> 'part')::uuid, (entry.value ->> 'weapon')::uuid
    from jsonb_each(p_slots) entry;
  exception when invalid_text_representation or not_null_violation
    or foreign_key_violation or unique_violation or check_violation then
    perform game.fail('robo-incompleto');
  end;

  select count(*), count(distinct pilot.ref),
         sum(data.cost) filter (where s.slot <> 'tronco'),
         game.rule_of('energyBase') + max(data.torso_bonus) filter (where s.slot = 'tronco')
    into v_ok, v_pilots, v_cost, v_limit
    from game.robot_slot s
    join game.item pilot on pilot.id = s.pilot_item and pilot.owner = v_me
      and pilot.kind = 'piloto' and pilot.auction_id is null and pilot.gig_id is null and pilot.post is null
    join game.item part on part.id = s.part_item and part.owner = v_me
      and part.kind = 'peca' and part.auction_id is null
    join game.part shape on shape.ref = part.ref and shape.slot = s.slot
    join game.pilot data on data.id::text = pilot.ref
    where s.player = v_me;
  if v_ok <> 5 then perform game.fail('robo-incompleto'); end if;
  if v_pilots <> 5 then perform game.fail('piloto-repetido'); end if;
  if v_cost > v_limit then perform game.fail('energia-excedida'); end if;
  select count(s.weapon_item), count(shape.ref), coalesce(sum(shape.load), 0) into v_worn, v_armed, v_load
    from game.robot_slot s
    left join game.item weapon on weapon.id = s.weapon_item and weapon.owner = v_me
      and weapon.kind = 'arma' and weapon.auction_id is null
    left join game.weapon shape on shape.ref = weapon.ref
      and shape.mount = case s.slot when 'cabeca' then 'costas' when 'pernas' then 'base' else 'mao' end
    where s.player = v_me;
  if v_worn <> v_armed then perform game.fail('arma-invalida'); end if;
  if v_load > (select game.rule_of('loadBase') + game.rule_of('loadPerLevel') * (part.level - 1)
               from game.robot_slot s join game.item part on part.id = s.part_item where s.player = v_me and s.slot = 'tronco') then
    perform game.fail('carga-excedida');
  end if;
  update game.player set robot_name = btrim(p_name) where id = v_me;
  return game.snapshot(v_me);
end $$;

create or replace function public.start_game(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_ref text; v_slot text;
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9_]{3,16}$' then perform game.fail('nome-invalido'); end if;
  if exists (select 1 from game.player where id = v_me) then perform game.fail('ja-comecou'); end if;
  begin
    insert into game.player (id, name, coins, last_cycle, trophies, robot_name)
      values (v_me, p_name, game.rule_of('startCoins'), game.current_cycle(), game.rule_of('startTrophies'), 'Mecha ' || p_name);
  exception when unique_violation then
    perform game.fail('nome-usado');
  end;

  for v_ref in
    (select id::text from game.pilot where active and rarity = 'comum' order by random() limit 6)
    union all
    (select id::text from game.pilot where active and rarity = 'raro' order by random() limit 2)
  loop
    perform game.give_item(v_me, 'piloto', v_ref, 1, true);
  end loop;
  for v_slot in select distinct slot from game.part loop
    select ref into v_ref from game.part where slot = v_slot order by random() limit 1;
    perform game.give_item(v_me, 'peca', v_ref, 1, true);
  end loop;

  -- O robô já sai montado, para dar para lutar no primeiro minuto.
  insert into game.robot_slot (player, slot, pilot_item, part_item)
  select v_me, part.slot, pilot.id, piece.id
  from (select item.id, item.ref, row_number() over (order by item.ref) as n
        from game.item where owner = v_me and kind = 'peca') piece
  join game.part on part.ref = piece.ref
  join (select item.id, row_number() over (order by random()) as n
        from game.item where owner = v_me and kind = 'piloto') pilot on pilot.n = piece.n;
  perform game.arm_robot(v_me);
  return public.get_state();
end $$;

create or replace function public.get_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_player game.player; v_cycle bigint;
begin
  perform game.close_auctions();
  if not exists (select 1 from game.player where id = v_me) then return null; end if;
  perform game.begin_turn();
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
      'paidFightsLeft', greatest(0, game.rule_of('paidFightsPerCycle')
        - (select count(*) from game.fight where player = v_me and cycle = v_cycle and coins > 0 and stage is null))),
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
