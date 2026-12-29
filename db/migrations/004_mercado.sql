begin;

-- Entrega os leilões vencidos. Roda sozinho quando alguém abre o jogo ou o mercado.
create function game.close_auctions() returns void
language plpgsql set search_path = '' as $$
declare v_due uuid[]; v_people uuid[]; v_person uuid; v_auction game.auction; v_fee integer;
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
    else
      v_fee := ceil(v_auction.high_bid * game.rule_of('auctionFeePercent') / 100.0);
      update game.item set auction_id = null, owner = v_auction.high_bidder, created_at = clock_timestamp()
        where id = v_auction.item_id;
      update game.player set coins = coins + v_auction.high_bid - v_fee where id = v_auction.seller;
      update game.auction set status = 'vendido' where id = v_auction.id;
      perform game.announce('leilao', v_auction.high_bidder,
        v_auction.item || jsonb_build_object('price', v_auction.high_bid));
    end if;
  end loop;
end $$;

create function public.create_auction(p_item uuid, p_price integer, p_hours integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_id uuid;
begin
  if p_price is null or p_price not between game.rule_of('auctionMinPrice') and game.rule_of('auctionMaxPrice') then
    perform game.fail('preco-invalido');
  end if;
  if not exists (select 1 from game.auction_hours where hours = p_hours) then perform game.fail('prazo-invalido'); end if;
  if (select count(*) from game.auction where seller = v_me and status = 'aberto') >= game.rule_of('maxOpenAuctions') then
    perform game.fail('limite-de-leiloes');
  end if;
  perform game.take_items(v_me, array[p_item], true);
  insert into game.auction (seller, item_id, item, start_price, ends_at)
    select v_me, id, jsonb_build_object('kind', kind, 'ref', ref, 'level', level), p_price,
           game.clock() + make_interval(hours => p_hours)
    from game.item where id = p_item
    returning id into v_id;
  update game.item set auction_id = v_id where id = p_item;
end $$;

-- As moedas do lance saem na hora, e o lance anterior volta para quem deu.
create function public.place_bid(p_auction uuid, p_amount integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_auction game.auction; v_min integer;
begin
  select * into v_auction from game.auction where id = p_auction for update;
  if not found or v_auction.status <> 'aberto' or v_auction.ends_at <= game.clock() then
    perform game.fail('leilao-encerrado');
  end if;
  if v_auction.seller = v_me then perform game.fail('leilao-proprio'); end if;
  perform game.lock_players(array_remove(array[v_me, v_auction.high_bidder], null));

  v_min := case when v_auction.high_bid is null then v_auction.start_price
    else v_auction.high_bid + greatest(1, ceil(v_auction.high_bid * game.rule_of('auctionStepPercent') / 100.0)::integer) end;
  if p_amount is null or p_amount < v_min then perform game.fail('lance-baixo'); end if;
  if p_amount > game.rule_of('auctionMaxPrice') then perform game.fail('preco-invalido'); end if;

  if v_auction.high_bidder is not null then
    update game.player set coins = coins + v_auction.high_bid where id = v_auction.high_bidder;
  end if;
  perform game.pay(v_me, p_amount);
  -- Lance no fim estica o leilão, para ninguém levar no último segundo.
  update game.auction
    set high_bid = p_amount, high_bidder = v_me,
        ends_at = greatest(ends_at, game.clock() + interval '2 minutes')
    where id = p_auction;
end $$;

create function public.cancel_auction(p_auction uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_auction game.auction;
begin
  select * into v_auction from game.auction where id = p_auction and seller = v_me for update;
  if not found or v_auction.status <> 'aberto' then perform game.fail('leilao-encerrado'); end if;
  if v_auction.high_bidder is not null then perform game.fail('leilao-com-lance'); end if;
  update game.item set auction_id = null where id = v_auction.item_id;
  update game.auction set status = 'cancelado' where id = p_auction;
end $$;

create function public.get_market() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  perform game.close_auctions();
  return jsonb_build_object('now', extract(epoch from game.clock()), 'auctions', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id, 'item', a.item, 'seller', seller.name, 'mine', a.seller = v_me,
      'leading', a.high_bidder is not distinct from v_me, 'price', a.high_bid, 'startPrice', a.start_price,
      'endsAt', extract(epoch from a.ends_at)) order by a.ends_at), '[]'::jsonb)
    from (select * from game.auction where status = 'aberto' and ends_at > game.clock() order by ends_at limit 200) a
    join game.player seller on seller.id = a.seller));
end $$;

create function public.create_offer(p_player text, p_give uuid[], p_want uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid; v_max integer := game.rule_of('maxItemsPerSide');
begin
  select id into v_other from game.player where lower(name) = lower(btrim(p_player));
  if v_other is null then perform game.fail('sem-jogador'); end if;
  if v_other = v_me then perform game.fail('troca-propria'); end if;
  if cardinality(p_give) > v_max or cardinality(p_want) > v_max then perform game.fail('itens-invalidos'); end if;
  perform game.lock_players(array[v_me, v_other]);
  if (select count(*) from game.offer where sender = v_me and status = 'aberta') >= game.rule_of('maxOpenOffers') then
    perform game.fail('limite-de-ofertas');
  end if;
  perform game.take_items(v_me, p_give, true);
  perform game.take_items(v_other, p_want, true);
  insert into game.offer (sender, receiver, give, want, give_items, want_items)
    values (v_me, v_other, p_give, p_want, game.items_json(p_give), game.items_json(p_want));
end $$;

create function public.answer_offer(p_offer uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_offer game.offer;
begin
  select * into v_offer from game.offer where id = p_offer and receiver = v_me for update;
  if not found or v_offer.status <> 'aberta' then perform game.fail('oferta-encerrada'); end if;
  if p_accept is not true then
    update game.offer set status = 'recusada' where id = p_offer;
    return;
  end if;
  perform game.lock_players(array[v_offer.sender, v_me]);
  perform game.settle(v_offer.sender);
  perform game.settle(v_me);
  -- Tudo é conferido de novo: os itens podem ter mudado de mão desde o pedido.
  perform game.take_items(v_offer.sender, v_offer.give, true);
  perform game.take_items(v_me, v_offer.want, true);
  update game.item set owner = v_me, created_at = clock_timestamp() where id = any (v_offer.give);
  update game.item set owner = v_offer.sender, created_at = clock_timestamp() where id = any (v_offer.want);
  update game.offer set status = 'aceita' where id = p_offer;
  perform game.announce('troca', v_me, jsonb_build_object(
    'with', (select name from game.player where id = v_offer.sender)));
end $$;

create function public.cancel_offer(p_offer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  update game.offer set status = 'cancelada' where id = p_offer and sender = v_me and status = 'aberta';
  if not found then perform game.fail('oferta-encerrada'); end if;
end $$;

create function public.get_offers() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'mine', o.sender = v_me,
      'other', case when o.sender = v_me then receiver.name else sender.name end,
      'give', case when o.sender = v_me then o.give_items else o.want_items end,
      'get', case when o.sender = v_me then o.want_items else o.give_items end,
      'status', o.status,
      'valid', (select count(*) from game.item i
                where ((i.id = any (o.give) and i.owner = o.sender) or (i.id = any (o.want) and i.owner = o.receiver))
                  and i.auction_id is null
                  and not exists (select 1 from game.robot_slot s where i.id in (s.pilot_item, s.part_item)))
               = cardinality(o.give) + cardinality(o.want),
      'createdAt', extract(epoch from o.created_at)) order by o.created_at desc), '[]'::jsonb)
    from (select * from game.offer
          where v_me in (sender, receiver) and (status = 'aberta' or created_at > now() - interval '3 days')
          order by created_at desc limit 50) o
    join game.player sender on sender.id = o.sender
    join game.player receiver on receiver.id = o.receiver);
end $$;

commit;
