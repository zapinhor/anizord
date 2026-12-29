begin;

-- Relógio do jogo em um lugar só, para os testes poderem adiantar o tempo.
create function game.clock() returns timestamptz
language sql volatile set search_path = '' as $$ select clock_timestamp() $$;

create function game.rule_of(p_key text) returns integer
language sql stable strict set search_path = '' as $$ select value from game.rule where key = p_key $$;

create function game.fail(p_code text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception using message = p_code, errcode = 'P0001';
end $$;

-- Jogador da sessão. Sem login, falha fechado.
-- Os dados do token, já conferido pela Data API, são lidos antes de auth.user_id():
-- se a extensão for carregada aqui dentro (security definer), ela apaga o login.
create function game.session_user_id() returns uuid
language plpgsql stable set search_path = '' as $$
declare v_id uuid;
begin
  v_id := nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid;
  if v_id is null then v_id := nullif(auth.user_id(), '')::uuid; end if;
  if v_id is null then perform game.fail('sem-login'); end if;
  return v_id;
end $$;

create function game.current_cycle() returns bigint
language sql volatile set search_path = '' as $$
  select floor(extract(epoch from game.clock()) / game.rule_of('cycleSeconds'))::bigint
$$;

-- Tranca os jogadores sempre na mesma ordem, para duas operações não travarem uma à outra.
create function game.lock_players(p_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
declare v_found integer;
begin
  select count(*) into v_found from (
    select id from game.player where id = any (p_ids) order by id for update
  ) locked;
  if v_found <> (select count(distinct x) from unnest(p_ids) x) then perform game.fail('sem-jogador'); end if;
end $$;

create function game.income_of(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(income.coins), 0)::integer
  from game.item
  left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref
  join game.income on income.kind = item.kind
    and income.level = item.level
    and income.rarity = coalesce(pilot.rarity, 'peca')
  where item.owner = p_player
$$;

-- Fecha os ciclos vencidos com a coleção de agora. Chamar antes de mudar qualquer item.
create function game.settle(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare v_cycle bigint := game.current_cycle(); v_last bigint; v_count integer;
begin
  select last_cycle into v_last from game.player where id = p_player;
  if v_cycle <= v_last then return; end if;
  v_count := least(v_cycle - v_last, game.rule_of('maxCycles'))::integer;
  update game.player
    set pending = pending + v_count * game.income_of(p_player), last_cycle = v_cycle
    where id = p_player;
end $$;

-- Começo de toda ação: confere o login, tranca o jogador e fecha os ciclos.
create function game.begin_turn() returns uuid
language plpgsql set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  perform game.lock_players(array[v_me]);
  perform game.settle(v_me);
  return v_me;
end $$;

create function game.pay(p_player uuid, p_price integer) returns void
language plpgsql set search_path = '' as $$
begin
  if p_price is null or p_price < 0 then perform game.fail('preco-invalido'); end if;
  update game.player set coins = coins - p_price where id = p_player and coins >= p_price;
  if not found then perform game.fail('sem-moedas'); end if;
end $$;

create function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level, 'bound', p_item.bound,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when exists (select 1 from game.robot_slot s where p_item.id in (s.pilot_item, s.part_item)) then 'robo'
    end)
$$;

create function game.items_json(p_ids uuid[]) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(game.item_json(item) order by item.kind desc, item.level desc, item.ref), '[]'::jsonb)
  from game.item where id = any (p_ids)
$$;

create function game.give_item(p_owner uuid, p_kind text, p_ref text, p_level integer, p_bound boolean) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  insert into game.item (owner, kind, ref, level, bound)
    values (p_owner, p_kind, p_ref, p_level, p_bound) returning id into v_id;
  return v_id;
end $$;

-- Sorteio com peso: raridade mais alta, peso menor.
create function game.draw_pilot(p_anime integer) returns text
language sql volatile set search_path = '' as $$
  select id::text from game.pilot
  where p_anime is null or anime_id = p_anime
  order by -ln(1 - random()) / weight limit 1
$$;

create function game.announce(p_kind text, p_player uuid, p_data jsonb) returns void
language sql volatile set search_path = '' as $$
  insert into game.feed (kind, player, data) select p_kind, name, p_data from game.player where id = p_player
$$;

-- Itens livres de um dono, trancados: fora do robô, fora de leilão e sem repetição.
create function game.take_items(p_owner uuid, p_ids uuid[], p_tradable boolean) returns void
language plpgsql set search_path = '' as $$
declare v_found integer; v_busy integer; v_bound integer;
begin
  if p_ids is null or cardinality(p_ids) = 0
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x) then
    perform game.fail('itens-invalidos');
  end if;
  select count(*), count(*) filter (where auction_id is not null), count(*) filter (where bound)
    into v_found, v_busy, v_bound
    from (select * from game.item where id = any (p_ids) and owner = p_owner order by id for update) mine;
  if v_found <> cardinality(p_ids) then perform game.fail('itens-indisponiveis'); end if;
  if v_busy > 0 or exists (
    select 1 from game.robot_slot where pilot_item = any (p_ids) or part_item = any (p_ids)
  ) then perform game.fail('item-em-uso'); end if;
  if p_tradable and v_bound > 0 then perform game.fail('item-preso'); end if;
end $$;

-- Robô completo no formato que a simulação lê; null se faltar alguma parte.
create function game.snapshot(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when count(*) = 5 then jsonb_build_object(
    'name', (select robot_name from game.player where id = p_player),
    'slots', jsonb_object_agg(s.slot, jsonb_build_object(
      'pilot', pilot.ref::integer, 'pilotLevel', pilot.level, 'part', part.ref, 'partLevel', part.level)))
  end
  from game.robot_slot s
  join game.item pilot on pilot.id = s.pilot_item
  join game.item part on part.id = s.part_item
  where s.player = p_player
$$;

commit;
