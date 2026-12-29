-- Leilões com histórico e lance automático, avisos, extrato, figurinhas nas trocas e aberturas no mural.
begin;

create table game.bid (
  id bigint generated always as identity primary key,
  auction uuid not null references game.auction (id),
  player uuid not null references game.player (id),
  amount integer not null check (amount > 0),
  auto boolean not null default false,
  created_at timestamptz not null default now()
);
create index bid_auction on game.bid (auction, id desc);
create index bid_player on game.bid (player);

create table game.auto_bid (
  auction uuid not null references game.auction (id),
  player uuid not null references game.player (id),
  max integer not null check (max > 0),
  created_at timestamptz not null default clock_timestamp(),
  primary key (auction, player)
);

create table game.notice (
  id bigint generated always as identity primary key,
  player uuid not null references game.player (id),
  kind text not null,
  data jsonb not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notice_player on game.notice (player, id desc);

create table game.sticker (id text primary key);
alter table game.offer add column sticker text references game.sticker (id);
alter table game.offer add column reply text references game.sticker (id);
alter table game.auction add column fee integer not null default 0;
alter table game.player add column packs_opened integer not null default 0;

-- Avisos -------------------------------------------------------------------

-- Guarda os 100 últimos de cada jogador.
create function game.notify(p_player uuid, p_kind text, p_data jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  insert into game.notice (player, kind, data, created_at) values (p_player, p_kind, p_data, game.clock());
  delete from game.notice where player = p_player
    and id <= (select id from game.notice where player = p_player order by id desc offset 100 limit 1);
end $$;

create function public.get_notices() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'data', n.data, 'read', n.read,
      'at', extract(epoch from n.created_at)) order by n.id desc), '[]'::jsonb)
    from game.notice n where n.player = v_me);
end $$;

-- p_until: o aviso mais novo que a tela mostrou, para não marcar um que chegou depois.
create function public.read_notices(p_until bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  update game.notice set read = true where player = v_me and not read and id <= p_until;
end $$;

-- Mural --------------------------------------------------------------------

create or replace function game.announce(p_kind text, p_player uuid, p_data jsonb) returns void
language plpgsql volatile set search_path = '' as $$
declare v_id bigint;
begin
  insert into game.feed (kind, player, data) select p_kind, name, p_data from game.player where id = p_player returning id into v_id;
  delete from game.feed where id <= v_id - 500;
end $$;

-- O que qualquer um pode saber de uma carta, sem o id dela.
create function game.card_json(p_item game.item) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level, 'special', p_item.special, 'edition', p_item.edition)
$$;

create function public.get_feed() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform game.session_user_id();
  return (select coalesce(jsonb_agg(jsonb_build_object('kind', f.kind, 'player', f.player, 'data', f.data,
      'at', extract(epoch from f.created_at)) order by f.id desc), '[]'::jsonb)
    from (select * from game.feed order by id desc limit 40) f);
end $$;

-- A abertura vai para o mural com as 5 melhores cartas.
create or replace function public.open_packs(p_packs jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_entry jsonb; v_ids uuid[]; v_all uuid[] := '{}'; v_opened jsonb := '[]'::jsonb;
begin
  if p_packs is null or jsonb_typeof(p_packs) <> 'array' then perform game.fail('quantidade-invalida'); end if;
  if jsonb_array_length(p_packs) not between 1 and game.rule_of('packsPerOpening') then perform game.fail('quantidade-invalida'); end if;
  for v_entry in select value from jsonb_array_elements(p_packs) with ordinality order by ordinality loop
    v_ids := game.open_stock(v_me, v_entry ->> 'kind', v_entry ->> 'pack');
    v_all := v_all || v_ids;
    v_opened := v_opened || jsonb_build_array(jsonb_build_object(
      'kind', v_entry ->> 'kind', 'pack', v_entry ->> 'pack', 'items', game.items_json(v_ids)));
  end loop;
  update game.player set packs_opened = packs_opened + jsonb_array_length(p_packs) where id = v_me;
  perform game.announce('pacote', v_me, jsonb_build_object(
    'packs', (select jsonb_agg(jsonb_build_object('kind', one -> 'kind', 'pack', one -> 'pack')) from jsonb_array_elements(p_packs) one),
    'items', (select jsonb_agg(best.card order by best.place) from (
      select game.card_json(item) as card, row_number() over (
          order by item.kind = 'coringa' desc, array_position(array['lendario', 'epico', 'raro', 'comum'], pilot.rarity) nulls last,
                   item.special desc, item.ref) as place
      from game.item left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref
      where item.id = any (v_all)) best where best.place <= 5)));
  return jsonb_build_object('packs', v_opened);
end $$;

-- Leilões ------------------------------------------------------------------

create function game.next_bid(p_auction game.auction) returns integer
language sql stable set search_path = '' as $$
  select case when p_auction.high_bid is null then p_auction.start_price
    else p_auction.high_bid + greatest(1, ceil(p_auction.high_bid * game.rule_of('auctionStepPercent') / 100.0)::integer) end
$$;

-- Trava o leilão e todo mundo que pode pagar ou receber de volta nesta rodada.
create function game.lock_auction(p_auction uuid, p_bidder uuid) returns game.auction
language plpgsql set search_path = '' as $$
declare v_auction game.auction; v_people uuid[];
begin
  select * into v_auction from game.auction where id = p_auction for update;
  if not found or v_auction.status <> 'aberto' or v_auction.ends_at <= game.clock() then perform game.fail('leilao-encerrado'); end if;
  if v_auction.seller = p_bidder then perform game.fail('leilao-proprio'); end if;
  select array_agg(distinct person) into v_people from (
    select unnest(array[p_bidder, v_auction.high_bidder]) as person
    union select player from game.auto_bid where auction = p_auction
  ) everyone where person is not null;
  perform game.lock_players(v_people);
  return v_auction;
end $$;

-- Devolve as moedas de quem ganhava, põe o lance novo e deixa os automáticos responderem,
-- sempre pelo menor valor aceito. No fim só quem ficou na frente paga.
create function game.run_bids(p_auction game.auction, p_bidder uuid, p_amount integer) returns jsonb
language plpgsql set search_path = '' as $$
declare v_now game.auction := p_auction; v_next integer; v_rival uuid;
begin
  if p_auction.high_bidder is not null then
    update game.player set coins = coins + p_auction.high_bid where id = p_auction.high_bidder;
  end if;
  if p_amount is not null then
    if (select coins from game.player where id = p_bidder) < p_amount then perform game.fail('sem-moedas'); end if;
    v_now.high_bid := p_amount;
    v_now.high_bidder := p_bidder;
    insert into game.bid (auction, player, amount, created_at) values (p_auction.id, p_bidder, p_amount, game.clock());
  end if;
  loop
    v_next := game.next_bid(v_now);
    exit when v_next > game.rule_of('auctionMaxPrice');
    select auto.player into v_rival from game.auto_bid auto join game.player on player.id = auto.player
      where auto.auction = p_auction.id and auto.player is distinct from v_now.high_bidder and least(auto.max, player.coins) >= v_next
      order by auto.created_at, auto.player limit 1;
    exit when not found;
    v_now.high_bid := v_next;
    v_now.high_bidder := v_rival;
    insert into game.bid (auction, player, amount, auto, created_at) values (p_auction.id, v_rival, v_next, true, game.clock());
  end loop;
  perform game.pay(v_now.high_bidder, v_now.high_bid);

  if v_now.high_bid is distinct from p_auction.high_bid then
    -- Lance no fim estica o leilão, para ninguém levar no último segundo.
    update game.auction set high_bid = v_now.high_bid, high_bidder = v_now.high_bidder,
        ends_at = greatest(ends_at, game.clock() + interval '2 minutes')
      where id = p_auction.id;
    if p_auction.high_bidder is null then
      perform game.notify(p_auction.seller, 'lance', p_auction.item || jsonb_build_object('price', v_now.high_bid));
    elsif p_auction.high_bidder <> v_now.high_bidder then
      perform game.notify(p_auction.high_bidder, 'superado', p_auction.item || jsonb_build_object('price', v_now.high_bid));
    end if;
  end if;
  return jsonb_build_object('leading', v_now.high_bidder = p_bidder, 'price', v_now.high_bid);
end $$;

drop function public.place_bid(uuid, integer);
create function public.place_bid(p_auction uuid, p_amount integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_auction game.auction := game.lock_auction(p_auction, v_me);
begin
  if p_amount is null or p_amount < game.next_bid(v_auction) then perform game.fail('lance-baixo'); end if;
  if p_amount > game.rule_of('auctionMaxPrice') then perform game.fail('preco-invalido'); end if;
  return game.run_bids(v_auction, v_me, p_amount);
end $$;

-- Cobre os outros sozinho até p_max. Nulo desliga.
create function public.set_auto_bid(p_auction uuid, p_max integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_auction game.auction := game.lock_auction(p_auction, v_me); v_min integer := game.next_bid(v_auction);
begin
  if p_max is null then
    delete from game.auto_bid where auction = p_auction and player = v_me;
    return jsonb_build_object('leading', v_auction.high_bidder is not distinct from v_me, 'price', v_auction.high_bid);
  end if;
  if p_max < v_min then perform game.fail('lance-baixo'); end if;
  if p_max > game.rule_of('auctionMaxPrice') then perform game.fail('preco-invalido'); end if;
  if v_auction.high_bidder is distinct from v_me and (select coins from game.player where id = v_me) < v_min then
    perform game.fail('sem-moedas');
  end if;
  insert into game.auto_bid (auction, player, max) values (p_auction, v_me, p_max)
    on conflict (auction, player) do update set max = excluded.max;
  if v_auction.high_bidder is not distinct from v_me then
    return jsonb_build_object('leading', true, 'price', v_auction.high_bid);
  end if;
  return game.run_bids(v_auction, v_me, null);
end $$;

create or replace function game.close_auctions() returns void
language plpgsql set search_path = '' as $$
declare v_due uuid[]; v_people uuid[]; v_person uuid; v_auction game.auction; v_fee integer; v_buyer text; v_seller text;
begin
  select array_agg(id) into v_due from (
    select id from game.auction where status = 'aberto' and ends_at <= game.clock()
    order by ends_at limit 20 for update skip locked
  ) due;
  if v_due is null then return; end if;

  select array_agg(distinct person) into v_people
    from game.auction, unnest(array[seller, high_bidder]) person
    where id = any (v_due) and person is not null;
  perform game.lock_players(v_people);
  foreach v_person in array v_people loop perform game.settle(v_person); end loop;

  for v_auction in select * from game.auction where id = any (v_due) loop
    if v_auction.high_bidder is null then
      update game.item set auction_id = null where id = v_auction.item_id;
      update game.auction set status = 'sem-lances' where id = v_auction.id;
      perform game.notify(v_auction.seller, 'sem-lances', v_auction.item);
    else
      v_fee := ceil(v_auction.high_bid * game.rule_of('auctionFeePercent') / 100.0);
      select name into v_buyer from game.player where id = v_auction.high_bidder;
      select name into v_seller from game.player where id = v_auction.seller;
      update game.item set auction_id = null, owner = v_auction.high_bidder, created_at = clock_timestamp()
        where id = v_auction.item_id;
      update game.player set coins = coins + v_auction.high_bid - v_fee where id = v_auction.seller;
      update game.auction set status = 'vendido', fee = v_fee where id = v_auction.id;
      perform game.notify(v_auction.high_bidder, 'venceu', v_auction.item || jsonb_build_object('price', v_auction.high_bid, 'name', v_seller));
      perform game.notify(v_auction.seller, 'vendeu', v_auction.item || jsonb_build_object('price', v_auction.high_bid - v_fee, 'name', v_buyer));
      perform game.announce('leilao', v_auction.high_bidder,
        v_auction.item || jsonb_build_object('price', v_auction.high_bid));
    end if;
  end loop;
  delete from game.auto_bid where auction = any (v_due);
end $$;

create or replace function public.get_market() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  perform game.close_auctions();
  return jsonb_build_object('now', extract(epoch from game.clock()), 'auctions', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id, 'item', a.item, 'seller', seller.name, 'mine', a.seller = v_me,
      'leading', a.high_bidder is not distinct from v_me, 'price', a.high_bid, 'startPrice', a.start_price,
      'joined', exists (select 1 from game.bid where bid.auction = a.id and bid.player = v_me),
      'auto', (select max from game.auto_bid auto where auto.auction = a.id and auto.player = v_me),
      'bidCount', (select count(*) from game.bid where bid.auction = a.id),
      'bids', (select coalesce(jsonb_agg(jsonb_build_object('name', last.name, 'amount', last.amount, 'auto', last.auto,
                 'at', extract(epoch from last.created_at)) order by last.id desc), '[]'::jsonb)
               from (select bid.*, player.name from game.bid join game.player on player.id = bid.player
                     where bid.auction = a.id order by bid.id desc limit 3) last),
      'createdAt', extract(epoch from a.created_at),
      'endsAt', extract(epoch from a.ends_at)) order by a.ends_at), '[]'::jsonb)
    from (select * from game.auction where status = 'aberto' and ends_at > game.clock() order by ends_at limit 200) a
    join game.player seller on seller.id = a.seller));
end $$;

-- Compras e vendas fechadas em leilão, com os totais de sempre e as 100 últimas.
create function public.get_ledger() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  perform game.close_auctions();
  return (select jsonb_build_object(
      'bought', count(*) filter (where high_bidder = v_me), 'spent', coalesce(sum(high_bid) filter (where high_bidder = v_me), 0),
      'sold', count(*) filter (where seller = v_me), 'earned', coalesce(sum(high_bid - fee) filter (where seller = v_me), 0),
      'fees', coalesce(sum(fee) filter (where seller = v_me), 0),
      'entries', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'item', a.item, 'sold', a.seller = v_me,
          'other', other.name, 'price', a.high_bid, 'fee', a.fee, 'at', extract(epoch from a.ends_at)) order by a.ends_at desc), '[]'::jsonb)
        from (select * from game.auction where status = 'vendido' and v_me in (seller, high_bidder) order by ends_at desc limit 100) a
        join game.player other on other.id = case when a.seller = v_me then a.high_bidder else a.seller end))
    from game.auction where status = 'vendido' and v_me in (seller, high_bidder));
end $$;

-- Trocas com figurinha -----------------------------------------------------

drop function game.new_offer(uuid, uuid, uuid[], uuid[], uuid);
create function game.new_offer(p_me uuid, p_other uuid, p_give uuid[], p_want uuid[], p_answers uuid, p_sticker text) returns void
language plpgsql set search_path = '' as $$
declare v_max integer := game.rule_of('maxItemsPerSide');
begin
  if cardinality(p_give) > v_max or cardinality(p_want) > v_max then perform game.fail('itens-invalidos'); end if;
  perform game.lock_players(array[p_me, p_other]);
  if (select count(*) from game.offer where sender = p_me and status = 'aberta' and expires_at > game.clock())
     >= game.rule_of('maxOpenOffers') then
    perform game.fail('limite-de-ofertas');
  end if;
  perform game.take_items(p_me, p_give, true);
  perform game.take_items(p_other, p_want, true);
  if exists (select 1 from game.item where id = any (p_want) and locked) then perform game.fail('item-travado'); end if;
  insert into game.offer (sender, receiver, give, want, give_items, want_items, answers, sticker, created_at, expires_at)
    values (p_me, p_other, p_give, p_want, game.items_json(p_give), game.items_json(p_want), p_answers,
            (select id from game.sticker where id = p_sticker),
            game.clock(), game.clock() + make_interval(hours => game.rule_of('offerHours')));
  perform game.notify(p_other, case when p_answers is null then 'proposta' else 'contraproposta' end,
    jsonb_build_object('name', (select name from game.player where id = p_me)));
end $$;

drop function public.create_offer(text, uuid[], uuid[]);
create function public.create_offer(p_player text, p_give uuid[], p_want uuid[], p_sticker text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid;
begin
  select id into v_other from game.player where lower(name) = lower(btrim(p_player));
  if v_other is null then perform game.fail('sem-jogador'); end if;
  if v_other = v_me then perform game.fail('troca-propria'); end if;
  perform game.new_offer(v_me, v_other, p_give, p_want, null, p_sticker);
end $$;

drop function public.counter_offer(uuid, uuid[], uuid[]);
create function public.counter_offer(p_offer uuid, p_give uuid[], p_want uuid[], p_sticker text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_offer game.offer;
begin
  select * into v_offer from game.offer where id = p_offer and receiver = v_me for update;
  if not found or v_offer.status <> 'aberta' or v_offer.expires_at <= game.clock() then
    perform game.fail('oferta-encerrada');
  end if;
  update game.offer set status = 'respondida' where id = p_offer;
  perform game.new_offer(v_me, v_offer.sender, p_give, p_want, p_offer, p_sticker);
end $$;

drop function public.answer_offer(uuid, boolean);
create function public.answer_offer(p_offer uuid, p_accept boolean, p_sticker text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_offer game.offer; v_name text;
begin
  select * into v_offer from game.offer where id = p_offer and receiver = v_me for update;
  if not found or v_offer.status <> 'aberta' or v_offer.expires_at <= game.clock() then
    perform game.fail('oferta-encerrada');
  end if;
  select name into v_name from game.player where id = v_me;
  update game.offer set status = case when p_accept is true then 'aceita' else 'recusada' end,
      reply = (select id from game.sticker where id = p_sticker) where id = p_offer;
  perform game.notify(v_offer.sender, case when p_accept is true then 'aceita' else 'recusada' end, jsonb_build_object('name', v_name));
  if p_accept is not true then return; end if;
  perform game.lock_players(array[v_offer.sender, v_me]);
  perform game.settle(v_offer.sender);
  perform game.settle(v_me);
  -- Tudo é conferido de novo: os itens podem ter mudado de mão desde o pedido.
  perform game.take_items(v_offer.sender, v_offer.give, true);
  perform game.take_items(v_me, v_offer.want, true);
  update game.item set owner = v_me, created_at = clock_timestamp() where id = any (v_offer.give);
  update game.item set owner = v_offer.sender, created_at = clock_timestamp() where id = any (v_offer.want);
  perform game.announce('troca', v_me, jsonb_build_object('with', (select name from game.player where id = v_offer.sender)));
end $$;

create or replace function public.get_offers() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  update game.offer set status = 'vencida'
    where v_me in (sender, receiver) and status = 'aberta' and expires_at <= game.clock();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'mine', o.sender = v_me,
      'other', case when o.sender = v_me then receiver.name else sender.name end,
      'give', case when o.sender = v_me then o.give_items else o.want_items end,
      'get', case when o.sender = v_me then o.want_items else o.give_items end,
      'status', o.status, 'counter', o.answers is not null, 'sticker', o.sticker, 'reply', o.reply,
      'valid', (select count(*) from game.item i
                where ((i.id = any (o.give) and i.owner = o.sender) or (i.id = any (o.want) and i.owner = o.receiver))
                  and not game.is_busy(i)) = cardinality(o.give) + cardinality(o.want),
      'createdAt', extract(epoch from o.created_at),
      'expiresAt', extract(epoch from o.expires_at)) order by o.created_at desc), '[]'::jsonb)
    from (select * from game.offer
          where v_me in (sender, receiver) and (status = 'aberta' or created_at > game.clock() - interval '3 days')
          order by created_at desc limit 50) o
    join game.player sender on sender.id = o.sender
    join game.player receiver on receiver.id = o.receiver);
end $$;

commit;
