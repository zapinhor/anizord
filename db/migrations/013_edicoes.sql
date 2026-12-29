-- Cartas especiais (edições): sem nível na tela, com renda própria. Nascem da fusão de uma carta
-- do nível certo com o coringa daquela edição. A antiga "especial" dos pacotes passa a se chamar brilhante.
begin;

create table game.edition (
  id text primary key,
  -- Único nível de carta que o coringa aceita. A carta guarda esse nível, que vale na luta.
  level smallint not null check (level between 1 and 5),
  pilot_coins integer not null check (pilot_coins > 0),
  part_coins integer not null check (part_coins > 0)
);
alter table game.edition enable row level security;

-- Peso de cada tipo de carta extra: brilhante, coringa comum e o coringa de cada edição.
create table game.extra_card (id text primary key, weight integer not null check (weight > 0));
alter table game.extra_card enable row level security;

alter table game.item add column edition text references game.edition (id);
alter table game.item drop constraint item_kind_check;
alter table game.item add constraint item_kind_check check (
  (kind in ('piloto', 'peca') and (edition is null or not special))
  or (kind = 'coringa' and ref in ('coringa', 'aurora', 'blindada', 'magma', 'eclipse') and level = 1 and not special and edition is null)
);

drop function game.give_item(uuid, text, text, integer, boolean, boolean);
create function game.give_item(
  p_owner uuid, p_kind text, p_ref text, p_level integer, p_bound boolean, p_special boolean default false, p_edition text default null
) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  insert into game.item (owner, kind, ref, level, bound, special, edition)
    values (p_owner, p_kind, p_ref, p_level, p_bound, p_special, p_edition) returning id into v_id;
  return v_id;
end $$;

create or replace function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level,
    'bound', p_item.bound, 'locked', p_item.locked, 'special', p_item.special, 'edition', p_item.edition,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when p_item.gig_id is not null then 'bico'
      when game.is_busy(p_item) then 'robo'
    end)
$$;

-- Conta a cópia comum que rende mais de cada carta e, à parte, uma de cada edição dela. Coringa não rende.
create or replace function game.income_of(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(best.coins), 0)::integer + game.bonus_of(p_player)
  from (
    select max(case
      when edition.id is not null then case item.kind when 'piloto' then edition.pilot_coins else edition.part_coins end
      else income.coins * case when item.special then game.rule_of('specialIncome') else 1 end
    end) as coins
    from game.item
    left join game.edition on edition.id = item.edition
    left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref
    left join game.income on income.kind = item.kind
      and income.level = item.level
      and income.rarity = coalesce(pilot.rarity, 'peca')
    where item.owner = p_player and item.kind <> 'coringa'
    group by item.kind, item.ref, item.edition
  ) best
$$;

-- As cartas além das 5: brilhantes do mesmo sorteio do pacote ou, bem mais raro, coringas.
create or replace function game.give_extras(p_owner uuid, p_kind text, p_pack text) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_count integer; v_extra text; v_ids uuid[] := '{}';
begin
  select count into v_count from game.extra_count order by -ln(1 - random()) / percent limit 1;
  for i in 1..coalesce(v_count, 0) loop
    select id into v_extra from game.extra_card order by -ln(1 - random()) / weight limit 1;
    if v_extra <> 'brilhante' then
      v_ids := v_ids || game.give_item(p_owner, 'coringa', v_extra, 1, false);
    elsif p_kind = 'piloto' then
      v_ids := v_ids || game.give_pilot(p_owner, nullif(p_pack, 'geral'), true);
    else
      v_ids := v_ids || game.give_parts(p_owner, p_pack, 1, true);
    end if;
  end loop;
  return v_ids;
end $$;

-- Dois iguais viram o mesmo item um nível acima; três diferentes, um sorteado.
-- Uma carta também sobe com coringas comuns: tantos quanto o nível dela.
-- Com o coringa de uma edição, uma carta do nível que ele aceita vira aquela edição.
create or replace function public.fuse(p_items uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn();
  v_kinds integer; v_levels integer; v_refs integer; v_total integer; v_done integer;
  v_wild integer; v_molds integer; v_edition text;
  v_kind text; v_level integer; v_ref text; v_bound boolean; v_special boolean; v_new uuid;
begin
  perform game.take_items(v_me, p_items, false);
  select count(distinct kind), count(distinct level), count(distinct ref), count(*), count(edition),
         min(kind), min(level), min(ref), bool_or(special)
    into v_kinds, v_levels, v_refs, v_total, v_done, v_kind, v_level, v_ref, v_special
    from game.item where id = any (p_items) and kind <> 'coringa';
  select count(*) filter (where kind = 'coringa' and ref = 'coringa'),
         count(*) filter (where kind = 'coringa' and ref <> 'coringa'),
         min(ref) filter (where kind = 'coringa' and ref <> 'coringa'), bool_or(bound)
    into v_wild, v_molds, v_edition, v_bound
    from game.item where id = any (p_items);
  if v_kinds <> 1 or v_levels <> 1 or v_done > 0 or not (
    (v_wild = 0 and v_molds = 0 and v_total = 2 and v_refs = 1)
    or (v_wild = 0 and v_molds = 0 and v_total = 3 and v_refs = 3)
    or (v_total = 1 and v_molds = 0 and v_wild = v_level)
    or (v_total = 1 and v_molds = 1 and v_wild = 0)
  ) then
    perform game.fail('fusao-invalida');
  end if;

  if v_molds = 1 then
    if v_level <> (select level from game.edition where id = v_edition) then perform game.fail('coringa-nivel'); end if;
    delete from game.item where id = any (p_items);
    v_new := game.give_item(v_me, v_kind, v_ref, v_level, v_bound, false, v_edition);
    perform game.announce('especial', v_me, jsonb_build_object('kind', v_kind, 'ref', v_ref, 'edition', v_edition));
    return jsonb_build_object('items', game.items_json(array[v_new]));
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

-- Funde todos os pares livres e destravados, do nível 1 ao 4, aproveitando o que cada nível produz.
-- Cada brilhante faz par com uma comum enquanto houver, para nenhum brilho se perder à toa.
create function public.fuse_all() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_made uuid[]; v_all uuid[] := '{}'; v_best game.item;
begin
  for v_level in 1..4 loop
    with free as (
      select item.id, item.kind, item.ref, item.special, item.bound,
             row_number() over (partition by item.kind, item.ref order by item.special desc, item.created_at, item.id) as place,
             count(*) over (partition by item.kind, item.ref) / 2 as pairs
      from game.item
      where item.owner = v_me and item.kind <> 'coringa' and item.edition is null
        and item.level = v_level and not item.locked and not game.is_busy(item)
    ), used as (
      select * from free where place <= pairs * 2
    ), gone as (
      delete from game.item where id in (select id from used)
    ), made as (
      insert into game.item (owner, kind, ref, level, bound, special)
        select v_me, kind, ref, v_level + 1, bool_or(bound), bool_or(special)
        from used group by kind, ref, (place - 1) % pairs
        returning id
    )
    select coalesce(array_agg(id), '{}') into v_made from made;
    v_all := v_all || v_made;
  end loop;
  if cardinality(v_all) = 0 then perform game.fail('nada-a-fundir'); end if;

  -- Uma notícia só, da melhor carta, para não encher o mural.
  select * into v_best from game.item where id = any (v_all) and level >= 3 order by level desc, kind desc, ref limit 1;
  if found then
    perform game.announce('fusao', v_me, jsonb_build_object('kind', v_best.kind, 'ref', v_best.ref, 'level', v_best.level));
  end if;
  return jsonb_build_object('count', cardinality(v_all), 'items', game.items_json(v_all));
end $$;

-- A vitrine do leilão mostra se a carta é brilhante ou de uma edição.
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
    select v_me, id, jsonb_build_object('kind', kind, 'ref', ref, 'level', level, 'special', special, 'edition', edition), p_price,
           game.clock() + make_interval(hours => p_hours)
    from game.item where id = p_item
    returning id into v_id;
  update game.item set auction_id = v_id where id = p_item;
end $$;

-- O robô mostra a pintura das peças especiais, também para quem luta contra ele.
create or replace function game.snapshot(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when count(*) = 5 then jsonb_build_object(
    'name', (select robot_name from game.player where id = p_player),
    'slots', jsonb_object_agg(s.slot, jsonb_strip_nulls(jsonb_build_object(
      'pilot', pilot.ref::integer, 'pilotLevel', pilot.level,
      'part', part.ref, 'partLevel', part.level, 'partEdition', part.edition))))
  end
  from game.robot_slot s
  join game.item pilot on pilot.id = s.pilot_item
  join game.item part on part.id = s.part_item
  where s.player = p_player
$$;

revoke all on game.edition, game.extra_card from public;
revoke execute on all functions in schema game from public;
revoke execute on function public.fuse_all() from public, anonymous, authenticated;
grant execute on function public.fuse_all() to authenticated;

commit;
