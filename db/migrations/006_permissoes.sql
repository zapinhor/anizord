-- O Postgres libera toda função nova para PUBLIC. Aqui fecha tudo e abre só a
-- lista abaixo, e só para quem fez login.
begin;

revoke all on all tables in schema game from public;
revoke execute on all functions in schema game from public;

do $$
declare v_function text;
begin
  foreach v_function in array array[
    'start_game(text)', 'get_state()', 'claim_cycle()', 'open_universe(integer)', 'open_box(text)',
    'fuse(uuid[])', 'save_robot(text, jsonb)', 'create_auction(uuid, integer, integer)',
    'place_bid(uuid, integer)', 'cancel_auction(uuid)', 'get_market()', 'create_offer(text, uuid[], uuid[])',
    'answer_offer(uuid, boolean)', 'cancel_offer(uuid)', 'get_offers()', 'start_fight(integer)',
    'finish_fight(uuid, boolean)', 'get_ranking()', 'view_player(text)'
  ] loop
    execute 'revoke execute on function public.' || v_function || ' from public, anonymous, authenticated';
    execute 'grant execute on function public.' || v_function || ' to authenticated';
  end loop;
end $$;

commit;
