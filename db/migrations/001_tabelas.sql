-- Tudo do jogo fica no esquema "game", sem acesso direto para ninguém.
-- O navegador só alcança as funções liberadas em 006_permissoes.sql.
begin;

create schema game;
revoke all on schema game from public;

create table game.rule (key text primary key, value integer not null);
create table game.anime (id integer primary key, label text not null);
create table game.pilot (
  id integer primary key,
  anime_id integer not null references game.anime (id),
  name text not null,
  rarity text not null check (rarity in ('comum', 'raro', 'epico', 'lendario')),
  cost integer not null check (cost > 0),
  torso_bonus integer not null,
  weight integer not null check (weight > 0)
);
create index pilot_anime on game.pilot (anime_id);
create table game.part (ref text primary key, set_id text not null, slot text not null, unique (set_id, slot));
create table game.income (
  kind text not null,
  rarity text not null,
  level integer not null,
  coins integer not null check (coins >= 0),
  primary key (kind, rarity, level)
);
create table game.universe_count (count integer primary key, percent integer not null check (percent > 0));
create table game.auction_hours (hours integer primary key);
create table game.npc (stage integer primary key, name text not null, trophies integer not null, robot jsonb not null);

create table game.player (
  id uuid primary key,
  name text not null check (name ~ '^[A-Za-z0-9_]{3,16}$'),
  coins integer not null check (coins >= 0),
  pending integer not null default 0 check (pending >= 0),
  last_cycle bigint not null,
  trophies integer not null check (trophies >= 0),
  wins integer not null default 0,
  losses integer not null default 0,
  pilot_wins integer not null default 0,
  robot_name text not null default '',
  created_at timestamptz not null default now()
);
create unique index player_name on game.player (lower(name));
create index player_trophies on game.player (trophies desc);

create table game.auction (
  id uuid primary key default gen_random_uuid(),
  seller uuid not null references game.player (id),
  item_id uuid not null,
  item jsonb not null,
  start_price integer not null check (start_price > 0),
  high_bid integer check (high_bid >= start_price),
  high_bidder uuid references game.player (id),
  ends_at timestamptz not null,
  status text not null default 'aberto' check (status in ('aberto', 'vendido', 'sem-lances', 'cancelado')),
  created_at timestamptz not null default now(),
  check ((high_bid is null) = (high_bidder is null))
);
create index auction_open on game.auction (ends_at) where status = 'aberto';
create index auction_seller on game.auction (seller);
create index auction_bidder on game.auction (high_bidder);

create table game.item (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references game.player (id),
  kind text not null check (kind in ('piloto', 'peca')),
  ref text not null,
  level smallint not null check (level between 1 and 5),
  -- Item preso à conta: vem de graça e não pode ser trocado nem leiloado.
  bound boolean not null default false,
  auction_id uuid references game.auction (id),
  created_at timestamptz not null default clock_timestamp()
);
create index item_owner on game.item (owner);
create unique index item_auction on game.item (auction_id) where auction_id is not null;

create table game.robot_slot (
  player uuid not null references game.player (id),
  slot text not null check (slot in ('cabeca', 'tronco', 'bracoDireito', 'bracoEsquerdo', 'pernas')),
  pilot_item uuid not null unique references game.item (id),
  part_item uuid not null unique references game.item (id),
  primary key (player, slot)
);

create table game.offer (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references game.player (id),
  receiver uuid not null references game.player (id),
  give uuid[] not null,
  want uuid[] not null,
  give_items jsonb not null,
  want_items jsonb not null,
  status text not null default 'aberta' check (status in ('aberta', 'aceita', 'recusada', 'cancelada')),
  created_at timestamptz not null default now(),
  check (sender <> receiver)
);
create index offer_sender on game.offer (sender, status);
create index offer_receiver on game.offer (receiver, status);

create table game.fight (
  id uuid primary key default gen_random_uuid(),
  player uuid not null references game.player (id),
  opponent uuid references game.player (id),
  stage integer,
  seed integer not null,
  version integer not null,
  robot_a jsonb not null,
  robot_b jsonb not null,
  -- Troféus já descontados no começo; a vitória devolve e soma win_delta.
  loss_delta integer not null default 0,
  win_delta integer not null default 0,
  coins integer not null default 0,
  status text not null default 'aberta' check (status in ('aberta', 'vitoria', 'derrota')),
  cycle bigint not null,
  created_at timestamptz not null default now()
);
create index fight_player on game.fight (player, cycle);
create index fight_opponent on game.fight (opponent);

create table game.campaign (
  player uuid not null references game.player (id),
  stage integer not null references game.npc (stage),
  created_at timestamptz not null default now(),
  primary key (player, stage)
);

create table game.feed (
  id bigint generated always as identity primary key,
  kind text not null,
  player text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- Segunda tranca: mesmo com um GRANT errado no futuro, nada é visível.
do $$
declare t text;
begin
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'game' loop
    execute format('alter table game.%I enable row level security', t);
  end loop;
end $$;

commit;
