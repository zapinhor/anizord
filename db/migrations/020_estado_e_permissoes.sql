-- Estado do jogador com avisos, postos e mensagens, e as permissões das funções de 016 a 019.
begin;

create or replace function public.get_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_player game.player; v_cycle bigint;
begin
  perform game.close_auctions();
  if not exists (select 1 from game.player where id = v_me) then return null; end if;
  perform game.begin_turn();
  perform game.check_medals(v_me);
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
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'pack', pack, 'count', count) order by kind, pack), '[]'::jsonb)
              from game.stock where player = v_me),
    'robot', jsonb_build_object('name', v_player.robot_name, 'slots', (
      select coalesce(jsonb_object_agg(slot, jsonb_build_object('pilot', pilot_item, 'part', part_item)), '{}'::jsonb)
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
    'posts', (select coalesce(jsonb_agg(jsonb_build_object('post', post.id,
        'points', coalesce((select points from game.post_progress where player = v_me and post = post.id), 0),
        'rate', coalesce((select sum(game.post_points(item)) from game.item where item.owner = v_me and item.post = post.id), 0),
        'crew', (select coalesce(jsonb_object_agg(item.post_slot, item.id), '{}'::jsonb) from game.item where item.owner = v_me and item.post = post.id)) order by post.goal), '[]'::jsonb)
      from game.post));
end $$;

do $$
declare v_name text;
begin
  for v_name in select tablename from pg_catalog.pg_tables where schemaname = 'game' loop
    execute format('alter table game.%I enable row level security', v_name);
  end loop;
end $$;
revoke all on all tables in schema game from public;
revoke execute on all functions in schema game from public;

do $$
declare v_function text;
begin
  foreach v_function in array array[
    'get_notices()', 'read_notices(bigint)', 'get_feed()', 'place_bid(uuid, integer)', 'set_auto_bid(uuid, integer)', 'get_ledger()',
    'create_offer(text, uuid[], uuid[], text)', 'counter_offer(uuid, uuid[], uuid[], text)', 'answer_offer(uuid, boolean, text)',
    'set_post(text, integer, uuid)', 'claim_post(text)', 'get_bazaar()', 'buy_bazaar(bigint, integer)',
    'get_profile(text)', 'save_profile(text, uuid[], text[])', 'buy_cosmetic(text)', 'set_look(text, text)',
    'ask_friend(text)', 'answer_friend(text, boolean)', 'drop_friend(text)', 'block_player(text, boolean)', 'get_friends()',
    'get_chat(text)', 'send_message(text, text, text)', 'get_committee()', 'cast_vote(integer, boolean)'
  ] loop
    execute 'revoke execute on function public.' || v_function || ' from public, anonymous, authenticated';
    execute 'grant execute on function public.' || v_function || ' to authenticated';
  end loop;
end $$;

commit;
