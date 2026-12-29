-- Armas: cartas como as outras, com raridade, caixa e fusão próprias.
-- Rode junto com a 030 e o catálogo: a caixa do ciclo já conta com as armas.
begin;

create table game.weapon (
  ref text primary key,
  mount text not null check (mount in ('mao', 'costas', 'base')),
  rarity text not null check (rarity in ('comum', 'raro', 'epico', 'lendario')),
  load integer not null check (load > 0),
  weight integer not null check (weight > 0),
  active boolean not null default true
);
alter table game.weapon enable row level security;
revoke all on game.weapon from public;

alter table game.item drop constraint item_kind_check;
alter table game.item add constraint item_kind_check check (
  (kind in ('piloto', 'peca', 'arma') and (edition is null or not special))
  or (kind = 'coringa' and ref in ('coringa', 'aurora', 'blindada', 'magma', 'eclipse') and level = 1 and not special and edition is null)
);
alter table game.wish drop constraint wish_kind_check;
alter table game.wish add constraint wish_kind_check check (kind in ('piloto', 'peca', 'arma'));
alter table game.stock drop constraint stock_kind_check;
alter table game.stock add constraint stock_kind_check check (kind in ('piloto', 'peca', 'arma', 'ciclo'));

-- Sorteios -----------------------------------------------------------------

-- Como nos pilotos: a raridade sai primeiro. p_mount nulo aceita qualquer encaixe.
create function game.draw_weapon(p_mount text) returns text
language sql volatile set search_path = '' as $$
  select ref from (
    select ref, weight::float8 / count(*) over (partition by rarity) as share
    from game.weapon where active and (p_mount is null or mount = p_mount)
  ) pool
  order by -ln(1 - random()) / share limit 1
$$;

create function game.give_weapon(p_owner uuid, p_mount text, p_special boolean) returns uuid
language plpgsql set search_path = '' as $$
declare v_ref text := game.draw_weapon(p_mount);
begin
  if (select rarity from game.weapon where ref = v_ref) = 'lendario' then
    perform game.announce('lendario', p_owner, jsonb_build_object('kind', 'arma', 'ref', v_ref));
  end if;
  return game.give_item(p_owner, 'arma', v_ref, 1, false, p_special);
end $$;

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
    elsif p_kind = 'arma' then
      v_ids := v_ids || game.give_weapon(p_owner, nullif(p_pack, 'geral'), true);
    else
      v_ids := v_ids || game.give_parts(p_owner, p_pack, 1, true);
    end if;
  end loop;
  return v_ids;
end $$;

create or replace function game.pack_price(p_kind text, p_pack text) returns integer
language sql stable set search_path = '' as $$
  select case
    when p_kind = 'piloto' and p_pack = 'geral' then game.rule_of('pilotPackPrice')
    when p_kind = 'piloto' and exists (select 1 from game.pilot where active and class = p_pack) then game.rule_of('powerPackPrice')
    when p_kind = 'peca' and exists (select 1 from game.part_pack where pack = p_pack) then
      game.rule_of(case when p_pack = 'geral' then 'partPackPrice' else 'statPackPrice' end)
    when p_kind = 'arma' and p_pack = 'geral' then game.rule_of('weaponPackPrice')
    when p_kind = 'arma' and exists (select 1 from game.weapon where active and mount = p_pack) then game.rule_of('mountPackPrice')
  end
$$;

-- A caixa do ciclo traz pilotos, uma peça e uma arma.
create or replace function game.open_stock(p_player uuid, p_kind text, p_pack text) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_ids uuid[] := '{}'; v_left integer; v_cards integer := game.rule_of('cardsPerPack'); v_pilots integer; v_weapons integer; v_extra text := p_kind;
begin
  select count - 1 into v_left from game.stock where player = p_player and kind = p_kind and pack = p_pack for update;
  if v_left is null then perform game.fail('sem-pacote'); end if;
  if v_left = 0 then
    delete from game.stock where player = p_player and kind = p_kind and pack = p_pack;
  else
    update game.stock set count = v_left where player = p_player and kind = p_kind and pack = p_pack;
  end if;
  v_pilots := case p_kind when 'piloto' then v_cards when 'ciclo' then game.rule_of('pilotsPerCycleBox') else 0 end;
  v_weapons := case p_kind when 'arma' then v_cards when 'ciclo' then game.rule_of('weaponsPerCycleBox') else 0 end;
  for i in 1..v_pilots loop
    v_ids := v_ids || game.give_pilot(p_player, nullif(p_pack, 'geral'), false);
  end loop;
  if v_pilots + v_weapons < v_cards then v_ids := v_ids || game.give_parts(p_player, p_pack, v_cards - v_pilots - v_weapons, false); end if;
  for i in 1..v_weapons loop
    v_ids := v_ids || game.give_weapon(p_player, nullif(p_pack, 'geral'), false);
  end loop;
  if p_kind = 'ciclo' then v_extra := (array['piloto', 'peca', 'arma'])[1 + floor(random() * 3)::integer]; end if;
  return game.count_pity(p_player, v_ids || game.give_extras(p_player, v_extra, p_pack));
end $$;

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
          order by item.kind = 'coringa' desc, array_position(array['lendario', 'epico', 'raro', 'comum'], coalesce(pilot.rarity, weapon.rarity)) nulls last,
                   item.special desc, item.ref) as place
      from game.item left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref
        left join game.weapon on item.kind = 'arma' and weapon.ref = item.ref
      where item.id = any (v_all)) best where best.place <= 5)));
  return jsonb_build_object('packs', v_opened);
end $$;

-- Coleção ------------------------------------------------------------------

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
    left join game.weapon on item.kind = 'arma' and weapon.ref = item.ref
    left join game.income on income.kind = item.kind
      and income.level = item.level
      and income.rarity = coalesce(pilot.rarity, weapon.rarity, 'peca')
    where item.owner = p_player and item.kind <> 'coringa'
    group by item.kind, item.ref, item.edition
  ) best
$$;

create or replace function public.fuse(p_items uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn();
  v_kinds integer; v_levels integer; v_refs integer; v_total integer; v_done integer;
  v_wild integer; v_molds integer; v_edition text; v_shiny integer;
  v_kind text; v_level integer; v_ref text; v_bound boolean; v_special boolean; v_new uuid;
begin
  perform game.take_items(v_me, p_items, false);
  select count(distinct kind), count(distinct level), count(distinct ref), count(*), count(edition),
         min(kind), min(level), min(ref), count(*) filter (where special)
    into v_kinds, v_levels, v_refs, v_total, v_done, v_kind, v_level, v_ref, v_shiny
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
    elsif v_kind = 'arma' then v_ref := game.draw_weapon(null);
    else select ref into v_ref from game.part order by random() limit 1;
    end if;
  end if;
  v_special := case
    when v_shiny = v_total then true
    when v_shiny = 0 then false
    when v_total = 2 then random() * 100 < game.rule_of('shinyFusePercent')
    else random() * v_total < v_shiny end;
  delete from game.item where id = any (p_items);
  v_new := game.give_item(v_me, v_kind, v_ref, v_level + 1, v_bound, v_special);
  if v_level + 1 >= 3 then
    perform game.announce('fusao', v_me, jsonb_build_object('kind', v_kind, 'ref', v_ref, 'level', v_level + 1));
  end if;
  return jsonb_build_object('items', game.items_json(array[v_new]));
end $$;

create or replace function public.set_wish(p_kind text, p_ref text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  if p_on is not true then
    delete from game.wish where player = v_me and kind = p_kind and ref = p_ref;
    return;
  end if;
  if not exists (select 1 from game.pilot where p_kind = 'piloto' and active and id::text = p_ref)
     and not exists (select 1 from game.part where p_kind = 'peca' and ref = p_ref)
     and not exists (select 1 from game.weapon where p_kind = 'arma' and active and ref = p_ref) then
    perform game.fail('itens-indisponiveis');
  end if;
  insert into game.wish (player, kind, ref) values (v_me, p_kind, p_ref) on conflict do nothing;
  if (select count(*) from game.wish where player = v_me) > game.rule_of('maxWishes') then
    perform game.fail('limite-de-desejos');
  end if;
end $$;

create or replace function game.bazaar_offers(p_player uuid, p_cycle bigint) returns TABLE(slot integer, kind text, ref text, level integer, special boolean, price integer)
language plpgsql stable set search_path = '' as $$
declare v_seed text := p_player::text || ':' || p_cycle; v_rarity text; v_dice double precision;
begin
  v_rarity := case when game.dice(v_seed || ':1') < 0.6 then 'comum' else 'raro' end;
  return query select 1, 'piloto', pilot.id::text, 1, false, game.rule_of('bazaar' || initcap(v_rarity))
    from game.pilot where pilot.active and pilot.rarity = v_rarity order by md5(v_seed || ':1:' || pilot.id) limit 1;

  -- Um ciclo traz peça, o outro traz arma.
  v_dice := game.dice(v_seed || ':2');
  if p_cycle % 2 = 0 then
    return query select 2, 'peca', part.ref, place.level, false, game.rule_of('bazaarPart') * power(2, place.level - 1)::integer
      from game.part, (select case when v_dice < 0.5 then 1 when v_dice < 0.85 then 2 else 3 end as level) place
      order by md5(v_seed || ':2:' || part.ref) limit 1;
  else
    v_rarity := case when v_dice < 0.55 then 'comum' when v_dice < 0.9 then 'raro' else 'epico' end;
    return query select 2, 'arma', weapon.ref, 1, false, game.rule_of('bazaar' || initcap(v_rarity)) * game.rule_of('bazaarWeaponPercent') / 100
      from game.weapon where weapon.active and weapon.rarity = v_rarity order by md5(v_seed || ':2:' || weapon.ref) limit 1;
  end if;

  v_dice := game.dice(v_seed || ':3');
  v_rarity := case when v_dice < 0.58 then 'raro' when v_dice < 0.92 then 'epico' else 'lendario' end;
  return query select 3, 'piloto', pilot.id::text, 1, false, game.rule_of('bazaar' || initcap(v_rarity))
    from game.pilot where pilot.active and pilot.rarity = v_rarity order by md5(v_seed || ':3:' || pilot.id) limit 1;

  if game.dice(v_seed || ':4') < 0.3 then
    return query select 4, 'coringa', 'coringa', 1, false, game.rule_of('bazaarJoker');
  else
    v_rarity := case when game.dice(v_seed || ':4b') < 0.7 then 'comum' else 'raro' end;
    return query select 4, 'piloto', pilot.id::text, 1, true, game.rule_of('bazaar' || initcap(v_rarity)) * game.rule_of('bazaarShiny')
      from game.pilot where pilot.active and pilot.rarity = v_rarity order by md5(v_seed || ':4:' || pilot.id) limit 1;
  end if;
end $$;

revoke execute on all functions in schema game from public;

commit;
