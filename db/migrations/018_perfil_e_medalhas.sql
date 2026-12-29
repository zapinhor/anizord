-- Perfil com vitrine, medalhas e enfeites. Nada daqui muda a luta nem a renda.
begin;

alter table game.player add column bio text not null default '' check (length(bio) <= 160);
alter table game.player add column showcase uuid[] not null default '{}';
alter table game.player add column blocks text[] not null default '{}';
alter table game.player add column look jsonb not null default '{}';

create table game.medal (id text primary key, stat text not null, goal integer not null check (goal > 0));
create table game.medal_owned (
  player uuid not null references game.player (id),
  medal text not null references game.medal (id),
  created_at timestamptz not null default now(),
  primary key (player, medal)
);
create table game.cosmetic (id text primary key, kind text not null check (kind in ('capa', 'moldura', 'nome')), price integer not null check (price > 0));
create table game.cosmetic_owned (
  player uuid not null references game.player (id),
  cosmetic text not null references game.cosmetic (id),
  created_at timestamptz not null default now(),
  primary key (player, cosmetic)
);

-- Medalhas -----------------------------------------------------------------

create function game.medal_stats(p_player uuid) returns table (stat text, value bigint)
language sql stable set search_path = '' as $$
  with cards as (
    select kind, ref, max(level) as level from game.item where owner = p_player and kind <> 'coringa' group by kind, ref
  )
  select 'cartas', count(*) from cards
  union all select 'lendarios', count(*) from cards join game.pilot on cards.kind = 'piloto' and pilot.id::text = cards.ref where pilot.rarity = 'lendario'
  union all select 'maximo', count(*) from cards where level = 5
  union all select 'especiais', count(distinct edition) from game.item where owner = p_player and edition is not null
  union all select 'sets', count(*) from (
    select 1 from cards join game.part on cards.kind = 'peca' and part.ref = cards.ref group by part.set_id having count(*) = 5) whole
  union all select 'animes', count(*) from (
    select 1 from cards join game.pilot on cards.kind = 'piloto' and pilot.id::text = cards.ref and pilot.active
    group by pilot.anime_id
    having count(*) = (select count(*) from game.pilot every where every.active and every.anime_id = pilot.anime_id)) whole
  union all select 'pacotes', packs_opened from game.player where id = p_player
  union all select 'vitorias', wins from game.player where id = p_player
  union all select 'campanha', count(*) from game.campaign where player = p_player
  union all select 'trocas', count(*) from game.offer where status = 'aceita' and p_player in (sender, receiver)
  union all select 'vendas', count(*) from game.auction where status = 'vendido' and seller = p_player
  union all select 'compras', count(*) from game.auction where status = 'vendido' and high_bidder = p_player
$$;

-- Medalha ganha não se perde, mesmo que a carta vá embora.
create function game.check_medals(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare v_new text[];
begin
  with made as (
    insert into game.medal_owned (player, medal, created_at)
      select p_player, medal.id, game.clock() from game.medal join game.medal_stats(p_player) stats on stats.stat = medal.stat and stats.value >= medal.goal
      on conflict do nothing returning medal
  ) select array_agg(medal order by medal) into v_new from made;
  if v_new is not null then perform game.notify(p_player, 'medalha', jsonb_build_object('medals', v_new)); end if;
end $$;

-- Perfil -------------------------------------------------------------------

create function public.get_profile(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_player game.player;
begin
  select * into v_player from game.player where case when p_name is null then id = v_me else lower(name) = lower(btrim(p_name)) end;
  if not found then perform game.fail('sem-jogador'); end if;
  return jsonb_build_object(
    'name', v_player.name, 'mine', v_player.id = v_me, 'bio', v_player.bio, 'look', v_player.look, 'blocks', to_jsonb(v_player.blocks),
    'since', extract(epoch from v_player.created_at), 'seenAt', extract(epoch from v_player.seen_at),
    'trophies', v_player.trophies, 'wins', v_player.wins, 'losses', v_player.losses,
    'position', (select count(*) + 1 from game.player where trophies > v_player.trophies),
    'income', game.income_of(v_player.id), 'packs', v_player.packs_opened,
    'robot', game.snapshot(v_player.id),
    'showcase', (select coalesce(jsonb_agg(game.item_json(item) order by array_position(v_player.showcase, item.id)), '[]'::jsonb)
      from game.item where id = any (v_player.showcase) and owner = v_player.id),
    'stats', (select jsonb_object_agg(stat, value) from game.medal_stats(v_player.id)),
    'medals', (select coalesce(jsonb_agg(jsonb_build_object('id', medal, 'at', extract(epoch from created_at)) order by created_at, medal), '[]'::jsonb)
      from game.medal_owned where player = v_player.id),
    'cosmetics', case when v_player.id = v_me then (select coalesce(jsonb_agg(cosmetic order by cosmetic), '[]'::jsonb) from game.cosmetic_owned where player = v_me)
      else '[]'::jsonb end);
end $$;

create function public.save_profile(p_bio text, p_showcase uuid[], p_blocks text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_bio text := btrim(regexp_replace(regexp_replace(coalesce(p_bio, ''), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g'));
begin
  if length(v_bio) > 160 then perform game.fail('texto-longo'); end if;
  if coalesce(cardinality(p_showcase), 0) > game.rule_of('showcaseSize')
     or (select count(*) from game.item where id = any (p_showcase) and owner = v_me and kind <> 'coringa') <> coalesce(cardinality(p_showcase), 0) then
    perform game.fail('itens-indisponiveis');
  end if;
  if not coalesce(p_blocks, '{}') <@ array['vitrine', 'robo', 'medalhas', 'numeros']
     or (select count(distinct block) from unnest(p_blocks) block) <> coalesce(cardinality(p_blocks), 0) then
    perform game.fail('inesperado');
  end if;
  update game.player set bio = v_bio, showcase = coalesce(p_showcase, '{}'), blocks = coalesce(p_blocks, '{}') where id = v_me;
end $$;

create function public.buy_cosmetic(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_cosmetic game.cosmetic;
begin
  select * into v_cosmetic from game.cosmetic where id = p_id;
  if not found then perform game.fail('enfeite-invalido'); end if;
  insert into game.cosmetic_owned (player, cosmetic) values (v_me, p_id) on conflict do nothing;
  if not found then perform game.fail('enfeite-repetido'); end if;
  perform game.pay(v_me, v_cosmetic.price);
  update game.player set look = look || jsonb_build_object(v_cosmetic.kind, p_id) where id = v_me;
end $$;

-- p_id nulo tira o enfeite.
create function public.set_look(p_kind text, p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  if p_id is null then update game.player set look = look - p_kind where id = v_me; return; end if;
  if not exists (select 1 from game.cosmetic_owned join game.cosmetic on cosmetic.id = cosmetic_owned.cosmetic
                 where player = v_me and cosmetic.id = p_id and cosmetic.kind = p_kind) then
    perform game.fail('enfeite-invalido');
  end if;
  update game.player set look = look || jsonb_build_object(p_kind, p_id) where id = v_me;
end $$;

-- Ranking com enfeites e com quem está logo acima e logo abaixo.
create or replace function public.get_ranking() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return (
    with placed as (
      select p.*, row_number() over (order by p.trophies desc, p.wins desc, p.created_at) as position from game.player p
    ), mine as (select position from placed where id = v_me),
    shown as (
      select placed.*, jsonb_build_object(
        'position', position, 'name', name, 'trophies', trophies, 'wins', wins, 'losses', losses,
        'mine', id = v_me, 'look', look, 'robot', game.snapshot(id)) as row
      from placed where position <= 50 or position between (select position from mine) - 2 and (select position from mine) + 2
    )
    select jsonb_build_object(
      'players', (select coalesce(jsonb_agg(row order by position), '[]'::jsonb) from shown where position <= 50),
      'near', (select coalesce(jsonb_agg(row order by position), '[]'::jsonb) from shown
               where position between (select position from mine) - 2 and (select position from mine) + 2),
      'position', (select position from mine),
      'feed', public.get_feed()));
end $$;

commit;
