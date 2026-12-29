-- Postos: cenários com 4 lugares que juntam pontos por ciclo e viram prêmio. Sucataria: 4 ofertas por ciclo, só suas.
begin;

create table game.post (
  id text primary key,
  goal integer not null check (goal > 0),
  -- Prêmio de cada barra cheia: um pacote fechado ou um coringa comum.
  prize_kind text not null check (prize_kind in ('piloto', 'peca', 'coringa')),
  prize_ref text not null,
  -- O poder que rende mais em cada lugar.
  slots jsonb not null check (jsonb_typeof(slots) = 'array')
);
create table game.post_progress (
  player uuid not null references game.player (id),
  post text not null references game.post (id),
  points integer not null check (points >= 0),
  primary key (player, post)
);
alter table game.item add column post text references game.post (id);
alter table game.item add column post_slot smallint;
alter table game.item add constraint item_post_slot check ((post is null) = (post_slot is null));
create unique index item_post on game.item (owner, post, post_slot) where post is not null;

create or replace function game.is_busy(p_item game.item) returns boolean
language sql stable set search_path = '' as $$
  select p_item.auction_id is not null or p_item.gig_id is not null or p_item.post is not null
    or exists (select 1 from game.robot_slot s where p_item.id in (s.pilot_item, s.part_item))
$$;

create or replace function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level,
    'special', p_item.special, 'edition', p_item.edition, 'bound', p_item.bound, 'locked', p_item.locked,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when p_item.gig_id is not null then 'bico'
      when p_item.post is not null then 'posto'
      when game.is_busy(p_item) then 'robo'
    end)
$$;

-- Pontos por ciclo: a renda da carta, com metade a mais no lugar do poder dela.
create function game.post_points(p_item game.item) returns integer
language sql stable set search_path = '' as $$
  select ceil(
    case when p_item.edition is not null then (select pilot_coins from game.edition where id = p_item.edition)
      else (select coins from game.income where kind = 'piloto' and rarity = pilot.rarity and level = p_item.level)
        * case when p_item.special then game.rule_of('specialIncome') else 1 end end
    * case when pilot.class = post.slots ->> (p_item.post_slot - 1) then 1.5 else 1 end)::integer
  from game.pilot, game.post where pilot.id::text = p_item.ref and post.id = p_item.post
$$;

create or replace function game.settle(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare v_cycle bigint := game.current_cycle(); v_last bigint; v_count integer;
begin
  select last_cycle into v_last from game.player where id = p_player;
  if v_cycle <= v_last then return; end if;
  v_count := least(v_cycle - v_last, game.rule_of('maxCycles'))::integer;
  update game.player
    set pending = pending + v_count * game.income_of(p_player), last_cycle = v_cycle,
        boxes = least(boxes + v_count, game.rule_of('maxCycles'))
    where id = p_player;
  insert into game.post_progress as p (player, post, points)
    select p_player, item.post, v_count * sum(game.post_points(item)) from game.item
      where item.owner = p_player and item.post is not null group by item.post
    on conflict (player, post) do update set points = p.points + excluded.points;
end $$;

-- p_item nulo esvazia o lugar. Outra carta no lugar volta livre.
create function public.set_post(p_post text, p_slot integer, p_item uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_slots jsonb; v_ref text;
begin
  select slots into v_slots from game.post where id = p_post;
  if v_slots is null or p_slot is null or p_slot not between 1 and jsonb_array_length(v_slots) then perform game.fail('posto-invalido'); end if;
  update game.item set post = null, post_slot = null where owner = v_me and post = p_post and post_slot = p_slot and id is distinct from p_item;
  if p_item is null then return; end if;
  perform game.take_items(v_me, array[p_item], false);
  select ref into v_ref from game.item where id = p_item and kind = 'piloto';
  if v_ref is null then perform game.fail('posto-invalido'); end if;
  if exists (select 1 from game.item where owner = v_me and post = p_post and ref = v_ref) then perform game.fail('piloto-repetido'); end if;
  update game.item set post = p_post, post_slot = p_slot where id = p_item;
end $$;

-- Entrega um prêmio por barra cheia e guarda o que sobrou.
create function public.claim_post(p_post text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_post game.post; v_points integer; v_count integer;
begin
  select * into v_post from game.post where id = p_post;
  select points into v_points from game.post_progress where player = v_me and post = p_post for update;
  if v_post.id is null or coalesce(v_points, 0) < v_post.goal then perform game.fail('nada-a-receber'); end if;
  v_count := v_points / v_post.goal;
  update game.post_progress set points = v_points % v_post.goal where player = v_me and post = p_post;
  if v_post.prize_kind = 'coringa' then
    for i in 1..v_count loop perform game.give_item(v_me, 'coringa', v_post.prize_ref, 1, true); end loop;
  else
    insert into game.stock as s (player, kind, pack, count) values (v_me, v_post.prize_kind, v_post.prize_ref, v_count)
      on conflict (player, kind, pack) do update set count = s.count + excluded.count;
  end if;
  return jsonb_build_object('count', v_count);
end $$;

-- Quem está em um posto não pode pilotar.
create or replace function public.save_robot(p_name text, p_slots jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_ok integer; v_pilots integer; v_cost integer; v_limit integer;
begin
  if p_name is null or btrim(p_name) !~ '^[A-Za-z0-9À-ÖØ-öø-ÿ .''-]{2,24}$' then perform game.fail('nome-invalido'); end if;
  if p_slots is null or jsonb_typeof(p_slots) <> 'object' then perform game.fail('robo-incompleto'); end if;

  delete from game.robot_slot where player = v_me;
  begin
    insert into game.robot_slot (player, slot, pilot_item, part_item)
    select v_me, entry.key, (entry.value ->> 'pilot')::uuid, (entry.value ->> 'part')::uuid
    from jsonb_each(p_slots) entry;
  exception when invalid_text_representation or not_null_violation
    or foreign_key_violation or unique_violation or check_violation then
    perform game.fail('robo-incompleto');
  end;

  select count(*), count(distinct pilot.ref),
         sum(data.cost) filter (where s.slot <> 'tronco'),
         game.rule_of('energyBase') + max(data.torso_bonus) filter (where s.slot = 'tronco')
    into v_ok, v_pilots, v_cost, v_limit
    from game.robot_slot s
    join game.item pilot on pilot.id = s.pilot_item and pilot.owner = v_me
      and pilot.kind = 'piloto' and pilot.auction_id is null and pilot.gig_id is null and pilot.post is null
    join game.item part on part.id = s.part_item and part.owner = v_me
      and part.kind = 'peca' and part.auction_id is null
    join game.part shape on shape.ref = part.ref and shape.slot = s.slot
    join game.pilot data on data.id::text = pilot.ref
    where s.player = v_me;
  if v_ok <> 5 then perform game.fail('robo-incompleto'); end if;
  if v_pilots <> 5 then perform game.fail('piloto-repetido'); end if;
  if v_cost > v_limit then perform game.fail('energia-excedida'); end if;
  update game.player set robot_name = btrim(p_name) where id = v_me;
  return game.snapshot(v_me);
end $$;

-- Sucataria ----------------------------------------------------------------

create table game.bazaar_sale (
  player uuid not null references game.player (id),
  cycle bigint not null,
  slot integer not null,
  primary key (player, cycle, slot)
);

-- Número de 0 a 1 que é sempre o mesmo para a mesma semente.
create function game.dice(p_seed text) returns double precision
language sql immutable set search_path = '' as $$
  select ('x' || substr(md5(p_seed), 1, 8))::bit(32)::bigint / 4294967296.0::double precision
$$;

-- As 4 ofertas do ciclo. Nada fica gravado: a semente é o jogador e o ciclo.
create function game.bazaar_offers(p_player uuid, p_cycle bigint)
returns table (slot integer, kind text, ref text, level integer, special boolean, price integer)
language plpgsql stable set search_path = '' as $$
declare v_seed text := p_player::text || ':' || p_cycle; v_rarity text; v_dice double precision;
begin
  v_rarity := case when game.dice(v_seed || ':1') < 0.6 then 'comum' else 'raro' end;
  return query select 1, 'piloto', pilot.id::text, 1, false, game.rule_of('bazaar' || initcap(v_rarity))
    from game.pilot where pilot.active and pilot.rarity = v_rarity order by md5(v_seed || ':1:' || pilot.id) limit 1;

  v_dice := game.dice(v_seed || ':2');
  return query select 2, 'peca', part.ref, place.level, false, game.rule_of('bazaarPart') * power(2, place.level - 1)::integer
    from game.part, (select case when v_dice < 0.5 then 1 when v_dice < 0.85 then 2 else 3 end as level) place
    order by md5(v_seed || ':2:' || part.ref) limit 1;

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

create function public.get_bazaar() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_cycle bigint := game.current_cycle();
begin
  return jsonb_build_object('cycle', v_cycle, 'endsAt', (v_cycle + 1) * game.rule_of('cycleSeconds'), 'offers', (
    select jsonb_agg(jsonb_build_object('slot', o.slot, 'price', o.price,
      'item', jsonb_build_object('kind', o.kind, 'ref', o.ref, 'level', o.level, 'special', o.special, 'edition', null),
      'sold', exists (select 1 from game.bazaar_sale s where s.player = v_me and s.cycle = v_cycle and s.slot = o.slot)) order by o.slot)
    from game.bazaar_offers(v_me, v_cycle) o));
end $$;

-- p_cycle: o ciclo que a tela mostrava, para ninguém pagar por uma oferta que já trocou.
create function public.buy_bazaar(p_cycle bigint, p_slot integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_offer record; v_id uuid;
begin
  if p_cycle is distinct from game.current_cycle() then perform game.fail('sucata-trocou'); end if;
  select * into v_offer from game.bazaar_offers(v_me, p_cycle) o where o.slot = p_slot;
  if not found then perform game.fail('sucata-trocou'); end if;
  insert into game.bazaar_sale (player, cycle, slot) values (v_me, p_cycle, p_slot) on conflict do nothing;
  if not found then perform game.fail('sucata-vendida'); end if;
  delete from game.bazaar_sale where player = v_me and cycle < p_cycle;
  perform game.pay(v_me, v_offer.price);
  v_id := game.give_item(v_me, v_offer.kind, v_offer.ref, v_offer.level, false, v_offer.special);
  return jsonb_build_object('items', game.items_json(array[v_id]));
end $$;

commit;
