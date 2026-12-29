begin;

create function public.get_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_player game.player; v_cycle bigint;
begin
  perform game.close_auctions();
  if not exists (select 1 from game.player where id = v_me) then return null; end if;
  perform game.begin_turn();
  select * into v_player from game.player where id = v_me;
  v_cycle := game.current_cycle();
  return jsonb_build_object(
    'now', extract(epoch from game.clock()),
    'nextCycleAt', (v_cycle + 1) * game.rule_of('cycleSeconds'),
    'player', jsonb_build_object(
      'name', v_player.name, 'coins', v_player.coins, 'pending', v_player.pending,
      'income', game.income_of(v_me), 'trophies', v_player.trophies,
      'wins', v_player.wins, 'losses', v_player.losses, 'pilotWins', v_player.pilot_wins,
      'paidFightsLeft', greatest(0, game.rule_of('paidFightsPerCycle')
        - (select count(*) from game.fight where player = v_me and cycle = v_cycle and coins > 0 and stage is null))),
    'items', (select coalesce(jsonb_agg(game.item_json(item) order by item.created_at desc, item.id), '[]'::jsonb)
              from game.item where owner = v_me),
    'robot', jsonb_build_object('name', v_player.robot_name, 'slots', (
      select coalesce(jsonb_object_agg(slot, jsonb_build_object('pilot', pilot_item, 'part', part_item)), '{}'::jsonb)
      from game.robot_slot where player = v_me)),
    'campaign', (select coalesce(jsonb_agg(stage order by stage), '[]'::jsonb) from game.campaign where player = v_me),
    'offersWaiting', (select count(*) from game.offer where receiver = v_me and status = 'aberta'));
end $$;

create function public.start_game(p_name text) returns jsonb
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
    (select id::text from game.pilot where rarity = 'comum' order by random() limit 6)
    union all
    (select id::text from game.pilot where rarity = 'raro' order by random() limit 2)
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
  return public.get_state();
end $$;

create function public.claim_cycle() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_amount integer;
begin
  select pending into v_amount from game.player where id = v_me;
  if v_amount = 0 then perform game.fail('nada-a-receber'); end if;
  update game.player set coins = coins + pending, pending = 0 where id = v_me;
  return jsonb_build_object('coins', v_amount);
end $$;

create function public.open_universe(p_anime integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_count integer; v_ref text; v_ids uuid[] := '{}';
begin
  if not exists (select 1 from game.anime where id = p_anime) then perform game.fail('universo-invalido'); end if;
  perform game.pay(v_me, game.rule_of('universePrice'));
  select count into v_count from game.universe_count order by -ln(1 - random()) / percent limit 1;
  for i in 1..v_count loop
    v_ref := game.draw_pilot(p_anime);
    v_ids := v_ids || game.give_item(v_me, 'piloto', v_ref, 1, false);
    if (select rarity from game.pilot where id::text = v_ref) = 'lendario' then
      perform game.announce('lendario', v_me, jsonb_build_object('ref', v_ref));
    end if;
  end loop;
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;

-- Sem set: três peças diferentes de qualquer set. Com set: três partes dele.
create function public.open_box(p_set text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_ref text; v_ids uuid[] := '{}';
begin
  if p_set is not null and not exists (select 1 from game.part where set_id = p_set) then
    perform game.fail('set-invalido');
  end if;
  perform game.pay(v_me, game.rule_of(case when p_set is null then 'mixedBoxPrice' else 'setBoxPrice' end));
  for v_ref in
    select ref from game.part where p_set is null or set_id = p_set
    order by random() limit game.rule_of('partsPerBox')
  loop
    v_ids := v_ids || game.give_item(v_me, 'peca', v_ref, 1, false);
  end loop;
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;

-- Dois iguais viram o mesmo item um nível acima; três diferentes, um sorteado.
create function public.fuse(p_items uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn();
  v_kinds integer; v_levels integer; v_refs integer; v_total integer;
  v_kind text; v_level integer; v_ref text; v_bound boolean; v_new uuid;
begin
  perform game.take_items(v_me, p_items, false);
  select count(distinct kind), count(distinct level), count(distinct ref), count(*),
         min(kind), min(level), min(ref), bool_or(bound)
    into v_kinds, v_levels, v_refs, v_total, v_kind, v_level, v_ref, v_bound
    from game.item where id = any (p_items);
  if v_kinds <> 1 or v_levels <> 1
     or not ((v_total = 2 and v_refs = 1) or (v_total = 3 and v_refs = 3)) then
    perform game.fail('fusao-invalida');
  end if;
  if v_level >= 5 then perform game.fail('nivel-maximo'); end if;

  if v_total = 3 then
    if v_kind = 'piloto' then v_ref := game.draw_pilot(null);
    else select ref into v_ref from game.part order by random() limit 1;
    end if;
  end if;
  delete from game.item where id = any (p_items);
  v_new := game.give_item(v_me, v_kind, v_ref, v_level + 1, v_bound);
  if v_level + 1 >= 3 then
    perform game.announce('fusao', v_me, jsonb_build_object('kind', v_kind, 'ref', v_ref, 'level', v_level + 1));
  end if;
  return jsonb_build_object('items', game.items_json(array[v_new]));
end $$;

-- p_slots: {"cabeca": {"pilot": "<item>", "part": "<item>"}, ...} com as cinco partes.
create function public.save_robot(p_name text, p_slots jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_ok integer; v_pilots integer; v_cost integer; v_limit integer;
begin
  if p_name is null or btrim(p_name) !~ '^[A-Za-z0-9À-ÖØ-öø-ÿ .''-]{2,24}$' then perform game.fail('nome-invalido'); end if;
  if p_slots is null or jsonb_typeof(p_slots) <> 'object' then perform game.fail('robo-incompleto'); end if;

  delete from game.robot_slot where player = v_me;
  begin
    insert into game.robot_slot (player, slot, pilot_item, part_item)
    select v_me, entry.key, (entry.value ->> 'pilot')::uuid, (entry.value ->> 'part')::uuid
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
      and pilot.kind = 'piloto' and pilot.auction_id is null
    join game.item part on part.id = s.part_item and part.owner = v_me
      and part.kind = 'peca' and part.auction_id is null
    join game.part shape on shape.ref = part.ref and shape.slot = s.slot
    join game.pilot data on data.id::text = pilot.ref
    where s.player = v_me;
  if v_ok <> 5 then perform game.fail('robo-incompleto'); end if;
  if v_pilots <> 5 then perform game.fail('piloto-repetido'); end if;
  if v_cost > v_limit then perform game.fail('energia-excedida'); end if;
  update game.player set robot_name = btrim(p_name) where id = v_me;
  return game.snapshot(v_me);
end $$;

commit;
