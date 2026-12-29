-- Estado do jogador e robô, agora com caixas, desejos e bicos, e as permissões das funções novas.
begin;

create or replace function public.get_state() returns jsonb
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
      'income', game.income_of(v_me), 'boxes', v_player.boxes, 'trophies', v_player.trophies,
      'wins', v_player.wins, 'losses', v_player.losses, 'pilotWins', v_player.pilot_wins,
      'paidFightsLeft', greatest(0, game.rule_of('paidFightsPerCycle')
        - (select count(*) from game.fight where player = v_me and cycle = v_cycle and coins > 0 and stage is null))),
    'items', (select coalesce(jsonb_agg(game.item_json(item) order by item.created_at desc, item.id), '[]'::jsonb)
              from game.item where owner = v_me),
    'robot', jsonb_build_object('name', v_player.robot_name, 'slots', (
      select coalesce(jsonb_object_agg(slot, jsonb_build_object('pilot', pilot_item, 'part', part_item)), '{}'::jsonb)
      from game.robot_slot where player = v_me)),
    'campaign', (select coalesce(jsonb_agg(stage order by stage), '[]'::jsonb) from game.campaign where player = v_me),
    'offersWaiting', (select count(*) from game.offer where receiver = v_me and status = 'aberta' and expires_at > game.clock()),
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'ref', ref) order by created_at), '[]'::jsonb)
               from game.wish where player = v_me),
    'gigs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'job', job, 'level', level,
               'endsAt', extract(epoch from ends_at)) order by created_at), '[]'::jsonb)
             from game.gig where player = v_me and status = 'ativo'));
end $$;

-- p_slots: {"cabeca": {"pilot": "<item>", "part": "<item>"}, ...} com as cinco partes.
create or replace function public.save_robot(p_name text, p_slots jsonb) returns jsonb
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
      and pilot.kind = 'piloto' and pilot.auction_id is null and pilot.gig_id is null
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

revoke execute on all functions in schema game from public;

do $$
declare v_function text;
begin
  foreach v_function in array array[
    'set_lock(uuid, boolean)', 'set_wish(text, text, boolean)', 'get_card(text, text)', 'open_cycle_box()',
    'counter_offer(uuid, uuid[], uuid[])', 'start_gig(text, uuid[])', 'finish_gig(uuid)', 'cancel_gig(uuid)'
  ] loop
    execute 'revoke execute on function public.' || v_function || ' from public, anonymous, authenticated';
    execute 'grant execute on function public.' || v_function || ' to authenticated';
  end loop;
end $$;

commit;
