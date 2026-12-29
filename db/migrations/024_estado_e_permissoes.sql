-- Estado do jogador com nível dos postos, garantia e votações à espera, e as permissões das funções de 021 a 023.
begin;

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
    'committee', (select count(*) from game.proposal p where p.status = 'aberta'
      and not exists (select 1 from game.proposal_vote v where v.proposal = p.id and v.player = v_me)),
    'posts', (select coalesce(jsonb_agg(jsonb_build_object('post', post.id, 'level', stage.level, 'points', stage.points,
        'goal', game.post_goal(post.goal, stage.level), 'rate', game.post_rate(v_me, post.id, stage.level),
        'crew', (select coalesce(jsonb_object_agg(item.post_slot, item.id), '{}'::jsonb) from game.item where item.owner = v_me and item.post = post.id)) order by post.goal, post.id), '[]'::jsonb)
      from game.post
      left join game.post_progress mine on mine.player = v_me and mine.post = post.id
      cross join lateral (select coalesce(mine.level, 1)::integer as level, coalesce(mine.points, 0) as points) stage));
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
    'claim_cycle()', 'spin_wheel()', 'fuse_all(text[])', 'get_proposals()', 'suggest_candidate(integer)', 'vote_proposal(bigint, text)', 'react_proposal(bigint, text)'
  ] loop
    execute 'revoke execute on function public.' || v_function || ' from public, anonymous, authenticated';
    execute 'grant execute on function public.' || v_function || ' to authenticated';
  end loop;
end $$;

commit;
