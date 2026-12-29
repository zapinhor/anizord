-- Comprar não abre mais: universos e caixas ficam guardados, e o jogador abre de 1 a 5 de uma vez, misturando.
-- As funções antigas (open_pilot_pack e open_part_pack) saem na 015, depois que o site novo estiver no ar.
begin;

create table game.stock (
  player uuid not null references game.player (id),
  kind text not null check (kind in ('piloto', 'peca')),
  pack text not null,
  count integer not null check (count > 0),
  primary key (player, kind, pack)
);
alter table game.stock enable row level security;

-- Preço de um pacote. Nulo se ele não existe.
create function game.pack_price(p_kind text, p_pack text) returns integer
language sql stable set search_path = '' as $$
  select case
    when p_kind = 'piloto' and p_pack = 'geral' then game.rule_of('pilotPackPrice')
    when p_kind = 'piloto' and exists (select 1 from game.pilot where active and class = p_pack) then game.rule_of('powerPackPrice')
    when p_kind = 'peca' and exists (select 1 from game.part_pack where pack = p_pack) then
      game.rule_of(case when p_pack = 'geral' then 'partPackPrice' else 'statPackPrice' end)
  end
$$;

-- Tira um pacote do estoque e entrega as cartas dele.
create function game.open_stock(p_player uuid, p_kind text, p_pack text) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_ids uuid[] := '{}'; v_left integer;
begin
  select count - 1 into v_left from game.stock where player = p_player and kind = p_kind and pack = p_pack for update;
  if v_left is null then perform game.fail('sem-pacote'); end if;
  if v_left = 0 then
    delete from game.stock where player = p_player and kind = p_kind and pack = p_pack;
  else
    update game.stock set count = v_left where player = p_player and kind = p_kind and pack = p_pack;
  end if;
  if p_kind = 'piloto' then
    for i in 1..game.rule_of('cardsPerPack') loop
      v_ids := v_ids || game.give_pilot(p_player, nullif(p_pack, 'geral'), false);
    end loop;
  else
    v_ids := game.give_parts(p_player, p_pack, game.rule_of('cardsPerPack'), false);
  end if;
  return v_ids || game.give_extras(p_player, p_kind, p_pack);
end $$;

create function public.buy_packs(p_kind text, p_pack text, p_count integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_price integer := game.pack_price(p_kind, p_pack);
begin
  if v_price is null then perform game.fail('pacote-invalido'); end if;
  if p_count is null or p_count not between 1 and game.rule_of('maxPacksPerBuy') then perform game.fail('quantidade-invalida'); end if;
  perform game.pay(v_me, v_price * p_count);
  insert into game.stock as s (player, kind, pack, count) values (v_me, p_kind, p_pack, p_count)
    on conflict (player, kind, pack) do update set count = s.count + excluded.count;
end $$;

-- p_packs: [{"kind": "piloto", "pack": "geral"}, ...], na ordem em que serão mostrados.
create function public.open_packs(p_packs jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_entry jsonb; v_ids uuid[]; v_opened jsonb := '[]'::jsonb;
begin
  if p_packs is null or jsonb_typeof(p_packs) <> 'array' then perform game.fail('quantidade-invalida'); end if;
  if jsonb_array_length(p_packs) not between 1 and game.rule_of('packsPerOpening') then perform game.fail('quantidade-invalida'); end if;
  for v_entry in select value from jsonb_array_elements(p_packs) with ordinality order by ordinality loop
    v_ids := game.open_stock(v_me, v_entry ->> 'kind', v_entry ->> 'pack');
    v_opened := v_opened || jsonb_build_array(jsonb_build_object(
      'kind', v_entry ->> 'kind', 'pack', v_entry ->> 'pack', 'items', game.items_json(v_ids)));
  end loop;
  return jsonb_build_object('packs', v_opened);
end $$;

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
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'pack', pack, 'count', count) order by kind, pack), '[]'::jsonb)
              from game.stock where player = v_me),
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

revoke all on game.stock from public;
revoke execute on all functions in schema game from public;
revoke execute on function public.buy_packs(text, text, integer), public.open_packs(jsonb) from public, anonymous, authenticated;
grant execute on function public.buy_packs(text, text, integer), public.open_packs(jsonb) to authenticated;

commit;
