-- Recompensa do ciclo num pedido só, garantia de coringa especial, roleta e o sorteio do brilho na fusão.
-- A função antiga open_cycle_box sai na 025, depois que o site novo estiver no ar.
begin;

-- Recompensa do ciclo --------------------------------------------------------

alter table game.stock drop constraint stock_kind_check;
alter table game.stock add constraint stock_kind_check check (kind in ('piloto', 'peca', 'ciclo'));
alter table game.player add column pity integer not null default 0 check (pity >= 0);

create function game.add_stock(p_player uuid, p_kind text, p_pack text, p_count integer) returns void
language sql set search_path = '' as $$
  insert into game.stock as s (player, kind, pack, count) values (p_player, p_kind, p_pack, p_count)
    on conflict (player, kind, pack) do update set count = s.count + excluded.count
$$;

-- As moedas dos ciclos guardados entram na conta e as caixas vão para o estoque.
create or replace function public.claim_cycle() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_coins bigint; v_boxes integer;
begin
  select pending, boxes into v_coins, v_boxes from game.player where id = v_me;
  if v_coins = 0 and v_boxes = 0 then perform game.fail('nada-a-receber'); end if;
  update game.player set coins = coins + pending, pending = 0, boxes = 0 where id = v_me;
  if v_boxes > 0 then perform game.add_stock(v_me, 'ciclo', 'geral', v_boxes); end if;
  return jsonb_build_object('coins', v_coins, 'boxes', v_boxes);
end $$;

-- Garantia -------------------------------------------------------------------

-- Um coringa de especial, com o mesmo peso que eles têm nas cartas extras.
create function game.draw_mold() returns text
language sql volatile set search_path = '' as $$
  select extra.id from game.extra_card extra join game.edition on edition.id = extra.id
    order by -ln(1 - random()) / extra.weight limit 1
$$;

-- Conta os pacotes sem coringa de especial. No limite, ele vem de graça, e a conta recomeça.
create function game.count_pity(p_player uuid, p_ids uuid[]) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_pity integer; v_ids uuid[] := p_ids;
begin
  if exists (select 1 from game.item where id = any (p_ids) and kind = 'coringa' and ref <> 'coringa') then
    update game.player set pity = 0 where id = p_player;
    return v_ids;
  end if;
  update game.player set pity = pity + 1 where id = p_player returning pity into v_pity;
  if v_pity >= game.rule_of('pityPacks') then
    v_ids := v_ids || game.give_item(p_player, 'coringa', game.draw_mold(), 1, false);
    update game.player set pity = 0 where id = p_player;
  end if;
  return v_ids;
end $$;

-- Tira um pacote do estoque e entrega as cartas dele. A caixa do ciclo mistura pilotos e peças.
create or replace function game.open_stock(p_player uuid, p_kind text, p_pack text) returns uuid[]
language plpgsql set search_path = '' as $$
declare v_ids uuid[] := '{}'; v_left integer; v_cards integer := game.rule_of('cardsPerPack'); v_pilots integer; v_extra text := p_kind;
begin
  select count - 1 into v_left from game.stock where player = p_player and kind = p_kind and pack = p_pack for update;
  if v_left is null then perform game.fail('sem-pacote'); end if;
  if v_left = 0 then
    delete from game.stock where player = p_player and kind = p_kind and pack = p_pack;
  else
    update game.stock set count = v_left where player = p_player and kind = p_kind and pack = p_pack;
  end if;
  v_pilots := case p_kind when 'piloto' then v_cards when 'ciclo' then game.rule_of('pilotsPerCycleBox') else 0 end;
  for i in 1..v_pilots loop
    v_ids := v_ids || game.give_pilot(p_player, nullif(p_pack, 'geral'), false);
  end loop;
  if v_pilots < v_cards then v_ids := v_ids || game.give_parts(p_player, p_pack, v_cards - v_pilots, false); end if;
  if p_kind = 'ciclo' then v_extra := case when random() < 0.5 then 'piloto' else 'peca' end; end if;
  return game.count_pity(p_player, v_ids || game.give_extras(p_player, v_extra, p_pack));
end $$;

-- Roleta ---------------------------------------------------------------------

create table game.wheel_prize (
  id text primary key,
  weight integer not null check (weight > 0),
  -- moedas: amount moedas. pacote: ref "piloto:geral". brilhante, coringa e especial: uma carta.
  kind text not null check (kind in ('nada', 'moedas', 'pacote', 'brilhante', 'coringa', 'especial')),
  ref text,
  amount integer not null check (amount >= 0)
);

-- Paga, sorteia e entrega de uma vez. A tela só mostra a roda parando no que já saiu.
create function public.spin_wheel() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_prize game.wheel_prize; v_ids uuid[] := '{}'; v_mold text;
begin
  perform game.pay(v_me, game.rule_of('wheelPrice'));
  select * into v_prize from game.wheel_prize order by -ln(1 - random()) / weight limit 1;
  case v_prize.kind
    when 'nada' then null;
    when 'moedas' then update game.player set coins = coins + v_prize.amount where id = v_me;
    when 'pacote' then perform game.add_stock(v_me, split_part(v_prize.ref, ':', 1), split_part(v_prize.ref, ':', 2), v_prize.amount);
    when 'brilhante' then v_ids := array[game.give_pilot(v_me, null, true)];
    when 'coringa' then v_ids := array[game.give_item(v_me, 'coringa', 'coringa', 1, false)];
    when 'especial' then
      v_mold := game.draw_mold();
      v_ids := array[game.give_item(v_me, 'coringa', v_mold, 1, false)];
      perform game.announce('roleta', v_me, jsonb_build_object('kind', 'coringa', 'ref', v_mold));
  end case;
  return jsonb_build_object('prize', v_prize.id, 'items', game.items_json(v_ids));
end $$;

-- Fusão ----------------------------------------------------------------------

-- Dois iguais viram o mesmo item um nível acima; três diferentes, um sorteado.
-- O brilho entra no sorteio: brilhante com comum passa na chance da regra, duas brilhantes sempre,
-- e na mistura cada brilhante vale um terço. Coringa não apaga o brilho.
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

-- Funde os pares livres e destravados, do nível 1 ao 4, aproveitando o que cada nível produz.
-- Só junta brilhante com brilhante e comum com comum: aqui nenhum brilho vai a sorteio.
-- p_skip: cartas que o jogador deixou de fora, no formato "piloto:17".
drop function public.fuse_all();
create function public.fuse_all(p_skip text[] default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_made uuid[]; v_all uuid[] := '{}'; v_best game.item;
begin
  for v_level in 1..4 loop
    with free as (
      select item.id, item.kind, item.ref, item.special, item.bound,
             row_number() over (partition by item.kind, item.ref, item.special order by item.created_at, item.id) as place,
             count(*) over (partition by item.kind, item.ref, item.special) / 2 as pairs
      from game.item
      where item.owner = v_me and item.kind <> 'coringa' and item.edition is null
        and item.level = v_level and not item.locked and not game.is_busy(item)
        and item.kind || ':' || item.ref <> all (coalesce(p_skip, '{}'))
    ), used as (
      select * from free where place <= pairs * 2
    ), gone as (
      delete from game.item where id in (select id from used)
    ), made as (
      insert into game.item (owner, kind, ref, level, bound, special)
        select v_me, kind, ref, v_level + 1, bool_or(bound), special
        from used group by kind, ref, special, (place - 1) % pairs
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

commit;
