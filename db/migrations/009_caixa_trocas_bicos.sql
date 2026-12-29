-- Caixa grátis por ciclo, validade e contraproposta nas trocas, e Bicos.
begin;

alter table game.pilot add column class text;
alter table game.player add column boxes integer not null default 1 check (boxes >= 0);

create table game.job (
  id text primary key,
  coins integer not null check (coins >= 0),
  cycles integer not null check (cycles > 0),
  prize text check (prize in ('piloto', 'peca')),
  -- Uma entrada por vaga: a classe pedida ou null, se serve qualquer piloto.
  slots jsonb not null check (jsonb_typeof(slots) = 'array')
);
create table game.gig (
  id uuid primary key default gen_random_uuid(),
  player uuid not null references game.player (id),
  job text not null references game.job (id),
  level smallint not null check (level between 1 and 5),
  ends_at timestamptz not null,
  status text not null default 'ativo' check (status in ('ativo', 'pago', 'cancelado')),
  created_at timestamptz not null default now()
);
create unique index gig_active on game.gig (player, job) where status = 'ativo';
alter table game.job enable row level security;
alter table game.gig enable row level security;
alter table game.item add column gig_id uuid references game.gig (id);
create index item_gig on game.item (gig_id) where gig_id is not null;

alter table game.offer add column expires_at timestamptz not null default now() + interval '48 hours';
alter table game.offer add column answers uuid references game.offer (id);
alter table game.offer drop constraint offer_status_check;
alter table game.offer add constraint offer_status_check
  check (status in ('aberta', 'aceita', 'recusada', 'cancelada', 'vencida', 'respondida'));

-- Item em leilão, no robô ou em um bico não pode ser usado em outra coisa.
create function game.is_busy(p_item game.item) returns boolean
language sql stable set search_path = '' as $$
  select p_item.auction_id is not null or p_item.gig_id is not null
    or exists (select 1 from game.robot_slot s where p_item.id in (s.pilot_item, s.part_item))
$$;

create or replace function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level,
    'bound', p_item.bound, 'locked', p_item.locked,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when p_item.gig_id is not null then 'bico'
      when game.is_busy(p_item) then 'robo'
    end)
$$;

create or replace function game.take_items(p_owner uuid, p_ids uuid[], p_tradable boolean) returns void
language plpgsql set search_path = '' as $$
declare v_found integer; v_busy integer; v_bound integer;
begin
  if p_ids is null or cardinality(p_ids) = 0
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x) then
    perform game.fail('itens-invalidos');
  end if;
  perform 1 from game.item where id = any (p_ids) and owner = p_owner order by id for update;
  select count(*), count(*) filter (where game.is_busy(item)), count(*) filter (where bound)
    into v_found, v_busy, v_bound
    from game.item where id = any (p_ids) and owner = p_owner;
  if v_found <> cardinality(p_ids) then perform game.fail('itens-indisponiveis'); end if;
  if v_busy > 0 then perform game.fail('item-em-uso'); end if;
  if p_tradable and v_bound > 0 then perform game.fail('item-preso'); end if;
end $$;

-- Cada ciclo rende as moedas da coleção e uma caixa.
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
end $$;

-- Um piloto e uma peça.
create function public.open_cycle_box() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_pilot text := game.draw_pilot(null); v_part text; v_ids uuid[];
begin
  update game.player set boxes = boxes - 1 where id = v_me and boxes > 0;
  if not found then perform game.fail('sem-caixa'); end if;
  select ref into v_part from game.part order by random() limit 1;
  if (select rarity from game.pilot where id::text = v_pilot) = 'lendario' then
    perform game.announce('lendario', v_me, jsonb_build_object('ref', v_pilot));
  end if;
  v_ids := array[game.give_item(v_me, 'piloto', v_pilot, 1, false), game.give_item(v_me, 'peca', v_part, 1, false)];
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;

-- Trocas -------------------------------------------------------------------

create function game.new_offer(p_me uuid, p_other uuid, p_give uuid[], p_want uuid[], p_answers uuid) returns void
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
  insert into game.offer (sender, receiver, give, want, give_items, want_items, answers, created_at, expires_at)
    values (p_me, p_other, p_give, p_want, game.items_json(p_give), game.items_json(p_want), p_answers,
            game.clock(), game.clock() + make_interval(hours => game.rule_of('offerHours')));
end $$;

create or replace function public.create_offer(p_player text, p_give uuid[], p_want uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid;
begin
  select id into v_other from game.player where lower(name) = lower(btrim(p_player));
  if v_other is null then perform game.fail('sem-jogador'); end if;
  if v_other = v_me then perform game.fail('troca-propria'); end if;
  perform game.new_offer(v_me, v_other, p_give, p_want, null);
end $$;

-- Fecha a proposta recebida e devolve outra para quem mandou.
create function public.counter_offer(p_offer uuid, p_give uuid[], p_want uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_offer game.offer;
begin
  select * into v_offer from game.offer where id = p_offer and receiver = v_me for update;
  if not found or v_offer.status <> 'aberta' or v_offer.expires_at <= game.clock() then
    perform game.fail('oferta-encerrada');
  end if;
  update game.offer set status = 'respondida' where id = p_offer;
  perform game.new_offer(v_me, v_offer.sender, p_give, p_want, p_offer);
end $$;

create or replace function public.answer_offer(p_offer uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_offer game.offer;
begin
  select * into v_offer from game.offer where id = p_offer and receiver = v_me for update;
  if not found or v_offer.status <> 'aberta' or v_offer.expires_at <= game.clock() then
    perform game.fail('oferta-encerrada');
  end if;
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
      'status', o.status, 'counter', o.answers is not null,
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

-- Robô, itens que podem ser pedidos e lista de desejos de outro jogador.
create or replace function public.view_player(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_other game.player;
begin
  perform game.session_user_id();
  select * into v_other from game.player where lower(name) = lower(btrim(p_name));
  if not found then perform game.fail('sem-jogador'); end if;
  return jsonb_build_object('name', v_other.name, 'trophies', v_other.trophies, 'robot', game.snapshot(v_other.id),
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('kind', w.kind, 'ref', w.ref) order by w.created_at), '[]'::jsonb)
               from game.wish w where w.player = v_other.id),
    'items', (select coalesce(jsonb_agg(game.item_json(i::game.item)), '[]'::jsonb) from (
      select mine.* from game.item mine
      where mine.owner = v_other.id and not mine.bound and not mine.locked and not game.is_busy(mine)
      order by mine.kind desc, mine.level desc, mine.ref limit 300) i));
end $$;

-- Quantos existem, quem pode trocar e quem quer. Só entram desejos de quem jogou nos últimos 3 dias.
create function public.get_card(p_kind text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return jsonb_build_object(
    'have', (select count(*) from game.item where kind = p_kind and ref = p_ref),
    'want', (select count(*) from game.wish w join game.player p on p.id = w.player
             where w.kind = p_kind and w.ref = p_ref and p.seen_at > game.clock() - interval '3 days'),
    'owners', (select coalesce(jsonb_agg(jsonb_build_object('name', o.name, 'level', o.level) order by o.level desc, o.name), '[]'::jsonb)
      from (select p.name, max(i.level) as level from game.item i join game.player p on p.id = i.owner
            where i.kind = p_kind and i.ref = p_ref and i.owner <> v_me
              and not i.bound and not i.locked and not game.is_busy(i)
            group by p.name order by 2 desc, 1 limit 20) o),
    'wishers', (select coalesce(jsonb_agg(w.name order by w.name), '[]'::jsonb)
      from (select p.name from game.wish w join game.player p on p.id = w.player
            where w.kind = p_kind and w.ref = p_ref and w.player <> v_me
              and p.seen_at > game.clock() - interval '3 days'
            order by w.created_at limit 20) w));
end $$;

-- Bicos --------------------------------------------------------------------

-- p_items: um piloto por vaga, na ordem das vagas.
create function public.start_gig(p_job text, p_items uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_job game.job; v_id uuid; v_level integer; v_people integer; v_fit integer;
begin
  select * into v_job from game.job where id = p_job;
  if not found or cardinality(p_items) is distinct from jsonb_array_length(v_job.slots) then perform game.fail('bico-invalido'); end if;
  if exists (select 1 from game.gig where player = v_me and job = p_job and status = 'ativo') then
    perform game.fail('bico-em-andamento');
  end if;
  if (select count(*) from game.gig where player = v_me and status = 'ativo') >= game.rule_of('maxGigs') then
    perform game.fail('limite-de-bicos');
  end if;
  perform game.take_items(v_me, p_items, false);
  select min(item.level), count(distinct item.ref),
         count(*) filter (where item.kind = 'piloto'
           and (jsonb_typeof(v_job.slots -> (place.n - 1)::integer) = 'null'
                or v_job.slots ->> (place.n - 1)::integer = pilot.class))
    into v_level, v_people, v_fit
    from unnest(p_items) with ordinality place(id, n)
    join game.item on item.id = place.id
    left join game.pilot on item.kind = 'piloto' and pilot.id::text = item.ref;
  if v_fit <> cardinality(p_items) then perform game.fail('bico-classe'); end if;
  if v_people <> cardinality(p_items) then perform game.fail('piloto-repetido'); end if;
  insert into game.gig (player, job, level, ends_at)
    values (v_me, p_job, v_level, to_timestamp((game.current_cycle() + v_job.cycles) * game.rule_of('cycleSeconds')))
    returning id into v_id;
  update game.item set gig_id = v_id where id = any (p_items);
end $$;

-- Pago pelo nível do piloto mais fraco: nível 1 rende o valor cheio e cada nível soma 75%.
create function public.finish_gig(p_gig uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_gig game.gig; v_job game.job; v_coins integer; v_item uuid; v_ref text;
begin
  select * into v_gig from game.gig where id = p_gig and player = v_me and status = 'ativo' for update;
  if not found then perform game.fail('bico-invalido'); end if;
  if v_gig.ends_at > game.clock() then perform game.fail('bico-em-andamento'); end if;
  select * into v_job from game.job where id = v_gig.job;
  v_coins := v_job.coins * (3 * v_gig.level + 1) / 4;
  if v_job.prize = 'piloto' then v_item := game.give_item(v_me, 'piloto', game.draw_pilot(null), 1, true);
  elsif v_job.prize = 'peca' then
    select ref into v_ref from game.part order by random() limit 1;
    v_item := game.give_item(v_me, 'peca', v_ref, 1, true);
  end if;
  update game.item set gig_id = null where gig_id = p_gig;
  update game.gig set status = 'pago' where id = p_gig;
  update game.player set coins = coins + v_coins where id = v_me;
  return jsonb_build_object('coins', v_coins,
    'items', case when v_item is null then '[]'::jsonb else game.items_json(array[v_item]) end);
end $$;

-- Chama os pilotos de volta sem pagamento.
create function public.cancel_gig(p_gig uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  update game.gig set status = 'cancelado' where id = p_gig and player = v_me and status = 'ativo';
  if not found then perform game.fail('bico-invalido'); end if;
  update game.item set gig_id = null where gig_id = p_gig;
end $$;

commit;
