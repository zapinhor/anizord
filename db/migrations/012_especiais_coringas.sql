-- Pacotes e caixas com 5 cartas ou mais. As que passam de 5 são sempre especiais ou coringas.
begin;

-- Especial: a mesma carta, com arte laminada e renda maior. Coringa: vale como cópia na fusão.
alter table game.item add column special boolean not null default false;
alter table game.item drop constraint item_kind_check;
alter table game.item add constraint item_kind_check
  check (kind in ('piloto', 'peca') or (kind = 'coringa' and ref = 'coringa' and level = 1 and not special));

create table game.extra_count (count integer primary key check (count >= 0), percent integer not null check (percent > 0));
alter table game.extra_count enable row level security;
drop table game.universe_count;

drop function game.give_item(uuid, text, text, integer, boolean);
create function game.give_item(p_owner uuid, p_kind text, p_ref text, p_level integer, p_bound boolean, p_special boolean default false) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  insert into game.item (owner, kind, ref, level, bound, special)
    values (p_owner, p_kind, p_ref, p_level, p_bound, p_special) returning id into v_id;
  return v_id;
end $$;

create or replace function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level,
    'bound', p_item.bound, 'locked', p_item.locked, 'special', p_item.special,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when p_item.gig_id is not null then 'bico'
      when game.is_busy(p_item) then 'robo'
    end)
$$;

-- Só a cópia que rende mais conta em cada carta. Coringa não rende.
create or replace function game.income_of(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(best.coins), 0)::integer + game.bonus_of(p_player)
  from (
    select max(income.coins * case when item.special then game.rule_of('specialIncome') else 1 end) as coins
    from game.item
    left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref
    join game.income on income.kind = item.kind
      and income.level = item.level
      and income.rarity = coalesce(pilot.rarity, 'peca')
    where item.owner = p_player
    group by item.kind, item.ref
  ) best
$$;

-- Piloto sorteado para alguém. Lendário vira notícia.
create function game.give_pilot(p_owner uuid, p_class text, p_special boolean) returns uuid
language plpgsql set search_path = '' as $$
declare v_ref text := game.draw_pilot(p_class);
begin
  if (select rarity from game.pilot where id::text = v_ref) = 'lendario' then
    perform game.announce('lendario', p_owner, jsonb_build_object('ref', v_ref));
  end if;
  return game.give_item(p_owner, 'piloto', v_ref, 1, false, p_special);
end $$;

-- Peças diferentes entre si, com o peso de cada uma naquela caixa.
create function game.give_parts(p_owner uuid, p_pack text, p_count integer, p_special boolean) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_ref text; v_ids uuid[] := '{}';
begin
  for v_ref in
    select ref from game.part_pack where pack = p_pack
    order by -ln(1 - random()) / weight limit p_count
  loop
    v_ids := v_ids || game.give_item(p_owner, 'peca', v_ref, 1, false, p_special);
  end loop;
  return v_ids;
end $$;

-- As cartas além das 5. A especial sai do mesmo sorteio do pacote.
create function game.give_extras(p_owner uuid, p_kind text, p_pack text) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_count integer; v_ids uuid[] := '{}';
begin
  select count into v_count from game.extra_count order by -ln(1 - random()) / percent limit 1;
  for i in 1..coalesce(v_count, 0) loop
    if random() * 100 < game.rule_of('jokerPercent') then
      v_ids := v_ids || game.give_item(p_owner, 'coringa', 'coringa', 1, false);
    elsif p_kind = 'piloto' then
      v_ids := v_ids || game.give_pilot(p_owner, nullif(p_pack, 'geral'), true);
    else
      v_ids := v_ids || game.give_parts(p_owner, p_pack, 1, true);
    end if;
  end loop;
  return v_ids;
end $$;

-- p_pack: 'geral' ou um poder.
create function public.open_pilot_pack(p_pack text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn();
  v_class text := nullif(p_pack, 'geral');
  v_ids uuid[] := '{}';
begin
  if p_pack is null or (v_class is not null and not exists (select 1 from game.pilot where active and class = v_class)) then
    perform game.fail('pacote-invalido');
  end if;
  perform game.pay(v_me, game.rule_of(case when v_class is null then 'pilotPackPrice' else 'powerPackPrice' end));
  for i in 1..game.rule_of('cardsPerPack') loop
    v_ids := v_ids || game.give_pilot(v_me, v_class, false);
  end loop;
  v_ids := v_ids || game.give_extras(v_me, 'piloto', p_pack);
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;

create function public.open_part_pack(p_pack text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_ids uuid[];
begin
  if not exists (select 1 from game.part_pack where pack = p_pack) then perform game.fail('pacote-invalido'); end if;
  perform game.pay(v_me, game.rule_of(case when p_pack = 'geral' then 'partPackPrice' else 'statPackPrice' end));
  v_ids := game.give_parts(v_me, p_pack, game.rule_of('cardsPerPack'), false) || game.give_extras(v_me, 'peca', p_pack);
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;

-- Caixa grátis: pilotos e peças, com extras como as outras.
create or replace function public.open_cycle_box() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_pilots integer := game.rule_of('pilotsPerCycleBox'); v_ids uuid[] := '{}';
begin
  update game.player set boxes = boxes - 1 where id = v_me and boxes > 0;
  if not found then perform game.fail('sem-caixa'); end if;
  for i in 1..v_pilots loop
    v_ids := v_ids || game.give_pilot(v_me, null, false);
  end loop;
  v_ids := v_ids || game.give_parts(v_me, 'geral', game.rule_of('cardsPerPack') - v_pilots, false)
    || game.give_extras(v_me, case when random() < 0.5 then 'piloto' else 'peca' end, 'geral');
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;

-- Dois iguais viram o mesmo item um nível acima; três diferentes, um sorteado.
-- Uma carta também sobe com coringas: tantos quanto o nível dela.
-- Se alguma carta usada é especial, o resultado também é.
create or replace function public.fuse(p_items uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn();
  v_kinds integer; v_levels integer; v_refs integer; v_total integer; v_jokers integer;
  v_kind text; v_level integer; v_ref text; v_bound boolean; v_special boolean; v_new uuid;
begin
  perform game.take_items(v_me, p_items, false);
  select count(distinct kind), count(distinct level), count(distinct ref), count(*),
         min(kind), min(level), min(ref), bool_or(special)
    into v_kinds, v_levels, v_refs, v_total, v_kind, v_level, v_ref, v_special
    from game.item where id = any (p_items) and kind <> 'coringa';
  select count(*) filter (where kind = 'coringa'), bool_or(bound) into v_jokers, v_bound
    from game.item where id = any (p_items);
  if v_kinds <> 1 or v_levels <> 1 or not (
    (v_jokers = 0 and v_total = 2 and v_refs = 1)
    or (v_jokers = 0 and v_total = 3 and v_refs = 3)
    or (v_total = 1 and v_jokers = v_level)
  ) then
    perform game.fail('fusao-invalida');
  end if;
  if v_level >= 5 then perform game.fail('nivel-maximo'); end if;

  if v_total = 3 then
    if v_kind = 'piloto' then v_ref := game.draw_pilot(null);
    else select ref into v_ref from game.part order by random() limit 1;
    end if;
  end if;
  delete from game.item where id = any (p_items);
  v_new := game.give_item(v_me, v_kind, v_ref, v_level + 1, v_bound, v_special);
  if v_level + 1 >= 3 then
    perform game.announce('fusao', v_me, jsonb_build_object('kind', v_kind, 'ref', v_ref, 'level', v_level + 1));
  end if;
  return jsonb_build_object('items', game.items_json(array[v_new]));
end $$;

-- A vitrine do leilão mostra se a carta é especial.
create or replace function public.create_auction(p_item uuid, p_price integer, p_hours integer) returns void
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
    select v_me, id, jsonb_build_object('kind', kind, 'ref', ref, 'level', level, 'special', special), p_price,
           game.clock() + make_interval(hours => p_hours)
    from game.item where id = p_item
    returning id into v_id;
  update game.item set auction_id = v_id where id = p_item;
end $$;

revoke all on game.extra_count from public;
revoke execute on all functions in schema game from public;

do $$
declare v_function text;
begin
  foreach v_function in array array['open_pilot_pack(text)', 'open_part_pack(text)'] loop
    execute 'revoke execute on function public.' || v_function || ' from public, anonymous, authenticated';
    execute 'grant execute on function public.' || v_function || ' to authenticated';
  end loop;
end $$;

commit;
