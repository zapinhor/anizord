-- Postos com nível: o da carta mais fraca de lá. Barra cheia para, o prêmio cresce com o nível,
-- a equipe descansa depois e existem postos de evento, com data para acabar.
begin;

alter table game.item add column rest_until timestamptz;

alter table game.post drop constraint post_prize_kind_check;
alter table game.post add constraint post_prize_kind_check check (prize_kind in ('piloto', 'peca', 'coringa', 'brilhante'));
-- Quanto vem em cada nível, em %: 150 é um prêmio certo e outro em metade das vezes.
alter table game.post add column prizes jsonb not null default '[100, 100, 100, 100, 100]' check (jsonb_array_length(prizes) = 5);
alter table game.post add column ends_at timestamptz;

-- O nível fica gravado: posto vazio continua no nível que tinha, e a barra não some.
alter table game.post_progress add column level smallint not null default 1 check (level between 1 and 5);

-- Barras de antes: mantêm a mesma fração, na medida nova.
do $$
declare v_goal record;
begin
  for v_goal in select * from (values ('padaria', 48), ('antena', 96), ('fundicao', 320)) goals (id, goal) loop
    update game.post_progress p set points = round(least(p.points::numeric / post.goal, 1) * v_goal.goal)
      from game.post where post.id = p.post and post.id = v_goal.id;
    update game.post set goal = v_goal.goal where id = v_goal.id;
  end loop;
end $$;

create or replace function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level,
    'special', p_item.special, 'edition', p_item.edition, 'bound', p_item.bound, 'locked', p_item.locked,
    'restUntil', case when p_item.rest_until > game.clock() then extract(epoch from p_item.rest_until) end,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when p_item.gig_id is not null then 'bico'
      when p_item.post is not null then 'posto'
      when game.is_busy(p_item) then 'robo'
    end)
$$;

-- Pontos por ciclo: 2 no nível 1, dobrando a cada nível até o do posto. Brilhante e especial valem o dobro,
-- e o poder certo rende metade a mais. Lugar sem poder definido aceita qualquer um como certo.
drop function game.post_points(game.item);
create function game.post_points(p_item game.item, p_level integer) returns integer
language sql stable set search_path = '' as $$
  select power(2, least(p_item.level, p_level))::integer
    * case when p_item.special or p_item.edition is not null then 2 else 1 end
    * case when coalesce(post.slots ->> (p_item.post_slot - 1), pilot.class) = pilot.class then 3 else 2 end / 2
  from game.pilot, game.post where pilot.id::text = p_item.ref and post.id = p_item.post
$$;

create function game.post_goal(p_goal integer, p_level integer) returns integer
language sql immutable set search_path = '' as $$ select p_goal * power(2, p_level - 1)::integer $$;

create function game.post_rate(p_player uuid, p_post text, p_level integer) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(game.post_points(item, p_level)), 0)::integer from game.item where item.owner = p_player and item.post = p_post
$$;

create or replace function game.settle(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare v_cycle bigint := game.current_cycle(); v_last bigint; v_count integer; v_max integer := game.rule_of('maxCycles');
begin
  select last_cycle into v_last from game.player where id = p_player;
  if v_cycle <= v_last then return; end if;
  v_count := least(v_cycle - v_last, v_max)::integer;
  -- Cada caixa guardada é um ciclo à espera. Com todas cheias, a coleção para de render.
  update game.player
    set pending = pending + greatest(0, least(v_count, v_max - boxes)) * game.income_of(p_player), last_cycle = v_cycle,
        boxes = least(boxes + v_count, v_max)
    where id = p_player;
  -- Evento encerrado só conta os ciclos de antes do fim.
  update game.post_progress p
    set points = least(game.post_goal(post.goal, p.level), p.points + game.post_rate(p_player, p.post, p.level)
      * greatest(0, least(v_cycle, floor(extract(epoch from coalesce(post.ends_at, 'infinity'::timestamptz)) / game.rule_of('cycleSeconds')))
        - (v_cycle - v_count))::integer)
    from game.post where post.id = p.post and p.player = p_player;
  -- E, com a barra pela metade, libera quem estava lá.
  update game.item set post = null, post_slot = null
    from game.post, game.post_progress p
    where item.owner = p_player and item.post = post.id and post.ends_at <= game.clock()
      and p.player = p_player and p.post = post.id and p.points < game.post_goal(post.goal, p.level);
end $$;

-- p_item nulo esvazia o lugar. Outra carta no lugar volta livre.
create or replace function public.set_post(p_post text, p_slot integer, p_item uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_post game.post; v_item game.item; v_level integer; v_progress game.post_progress;
begin
  select * into v_post from game.post where id = p_post;
  if not found or p_slot is null or p_slot not between 1 and jsonb_array_length(v_post.slots) then perform game.fail('posto-invalido'); end if;
  insert into game.post_progress (player, post, points) values (v_me, p_post, 0) on conflict do nothing;
  select * into v_progress from game.post_progress where player = v_me and post = p_post for update;
  if v_progress.points >= game.post_goal(v_post.goal, v_progress.level) then perform game.fail('posto-cheio'); end if;
  if p_item is not null and v_post.ends_at <= game.clock() then perform game.fail('evento-encerrado'); end if;

  update game.item set post = null, post_slot = null where owner = v_me and post = p_post and post_slot = p_slot and id is distinct from p_item;
  if p_item is not null then
    perform game.take_items(v_me, array[p_item], false);
    select * into v_item from game.item where id = p_item;
    if v_item.kind <> 'piloto' then perform game.fail('posto-invalido'); end if;
    if v_item.rest_until > game.clock() then perform game.fail('carta-descansando'); end if;
    if exists (select 1 from game.item where owner = v_me and post = p_post and ref = v_item.ref) then perform game.fail('piloto-repetido'); end if;
    update game.item set post = p_post, post_slot = p_slot where id = p_item;
  end if;

  -- Subiu de nível: os pontos ficam, e a barra é maior. Desceu: a fração fica, para ninguém encher barra pequena com ponto grande.
  select min(level) into v_level from game.item where owner = v_me and post = p_post;
  if v_level is null or v_level = v_progress.level then return; end if;
  update game.post_progress
    set level = v_level, points = case when v_level > v_progress.level then points else points / power(2, v_progress.level - v_level)::integer end
    where player = v_me and post = p_post;
end $$;

-- Entrega o prêmio do nível, zera a barra e manda a equipe descansar.
create or replace function public.claim_post(p_post text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_post game.post; v_progress game.post_progress; v_percent integer; v_count integer; v_ids uuid[] := '{}';
begin
  select * into v_post from game.post where id = p_post;
  select * into v_progress from game.post_progress where player = v_me and post = p_post for update;
  if v_post.id is null or v_progress.points is null or v_progress.points < game.post_goal(v_post.goal, v_progress.level) then
    perform game.fail('nada-a-receber');
  end if;
  v_percent := (v_post.prizes ->> (v_progress.level - 1))::integer;
  v_count := v_percent / 100 + case when random() * 100 < v_percent % 100 then 1 else 0 end;
  update game.post_progress set points = 0, level = 1 where player = v_me and post = p_post;
  update game.item set post = null, post_slot = null, rest_until = game.clock() + make_interval(hours => game.rule_of('postRestHours'))
    where owner = v_me and post = p_post;
  if v_post.prize_kind = 'coringa' then
    for i in 1..v_count loop v_ids := v_ids || game.give_item(v_me, 'coringa', v_post.prize_ref, 1, true); end loop;
  elsif v_post.prize_kind = 'brilhante' then
    for i in 1..v_count loop v_ids := v_ids || game.give_pilot(v_me, null, true); end loop;
  elsif v_count > 0 then
    perform game.add_stock(v_me, v_post.prize_kind, v_post.prize_ref, v_count);
  end if;
  return jsonb_build_object('count', v_count, 'items', game.items_json(v_ids));
end $$;

-- Quem já trabalhava entra na conta do nível, com a mesma fração da barra.
insert into game.post_progress (player, post, points)
  select distinct owner, post, 0 from game.item where post is not null on conflict do nothing;
update game.post_progress p set level = crew.level
  from (select owner, post, min(level) as level from game.item where post is not null group by owner, post) crew
  where crew.owner = p.player and crew.post = p.post;
update game.post_progress p set points = p.points * power(2, p.level - 1)::integer where p.level > 1;

commit;
