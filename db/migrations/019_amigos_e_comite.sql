-- Amigos, conversas e o comitê que vota nos próximos personagens.
begin;

create table game.friend (
  asker uuid not null references game.player (id),
  receiver uuid not null references game.player (id),
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (asker, receiver),
  check (asker <> receiver)
);
create unique index friend_pair on game.friend (least(asker, receiver), greatest(asker, receiver));
create index friend_receiver on game.friend (receiver);

create table game.block (
  player uuid not null references game.player (id),
  other uuid not null references game.player (id),
  primary key (player, other)
);

create table game.message (
  id bigint generated always as identity primary key,
  sender uuid not null references game.player (id),
  receiver uuid not null references game.player (id),
  body text not null check (length(body) <= 300),
  sticker text references game.sticker (id),
  read boolean not null default false,
  created_at timestamptz not null default now(),
  check (body <> '' or sticker is not null)
);
create index message_pair on game.message (least(sender, receiver), greatest(sender, receiver), id desc);
create index message_unread on game.message (receiver) where not read;

create table game.candidate (id integer primary key, anime_id integer not null references game.anime (id), name text not null, active boolean not null default true);
create table game.vote (
  player uuid not null references game.player (id),
  candidate integer not null references game.candidate (id),
  created_at timestamptz not null default now(),
  primary key (player, candidate)
);
create index vote_candidate on game.vote (candidate);

-- O outro jogador. Quem bloqueou, ou foi bloqueado, some para a outra pessoa.
create function game.other_player(p_me uuid, p_name text) returns uuid
language plpgsql stable set search_path = '' as $$
declare v_other uuid;
begin
  select id into v_other from game.player where lower(name) = lower(btrim(p_name));
  if v_other = p_me then perform game.fail('amigo-proprio'); end if;
  if v_other is null or exists (select 1 from game.block where (player, other) in ((p_me, v_other), (v_other, p_me))) then
    perform game.fail('sem-jogador');
  end if;
  return v_other;
end $$;

create function game.are_friends(p_a uuid, p_b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from game.friend where accepted and (asker, receiver) in ((p_a, p_b), (p_b, p_a)))
$$;

-- Pedir para quem já pediu a você aceita na hora.
create function public.ask_friend(p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid := game.other_player(v_me, p_name); v_name text;
begin
  perform game.lock_players(array[v_me, v_other]);
  if exists (select 1 from game.friend where asker = v_me and receiver = v_other) or game.are_friends(v_me, v_other) then
    perform game.fail('amigo-repetido');
  end if;
  if (select count(*) from game.friend where asker = v_me or (accepted and receiver = v_me)) >= game.rule_of('maxFriends') then
    perform game.fail('limite-de-amigos');
  end if;
  select name into v_name from game.player where id = v_me;
  update game.friend set accepted = true where asker = v_other and receiver = v_me;
  if found then
    perform game.notify(v_other, 'amizade-aceita', jsonb_build_object('name', v_name));
  else
    insert into game.friend (asker, receiver) values (v_me, v_other);
    perform game.notify(v_other, 'amizade', jsonb_build_object('name', v_name));
  end if;
end $$;

create function public.answer_friend(p_name text, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid := game.other_player(v_me, p_name);
begin
  if p_accept then
    update game.friend set accepted = true where asker = v_other and receiver = v_me and not accepted;
    if not found then perform game.fail('amigo-sem-pedido'); end if;
    perform game.notify(v_other, 'amizade-aceita', jsonb_build_object('name', (select name from game.player where id = v_me)));
  else
    delete from game.friend where asker = v_other and receiver = v_me and not accepted;
  end if;
end $$;

-- Desfaz a amizade ou retira o pedido.
create function public.drop_friend(p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid := game.other_player(v_me, p_name);
begin
  delete from game.friend where (asker, receiver) in ((v_me, v_other), (v_other, v_me));
end $$;

create function public.block_player(p_name text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid;
begin
  select id into v_other from game.player where lower(name) = lower(btrim(p_name));
  if v_other is null or v_other = v_me then perform game.fail('sem-jogador'); end if;
  if p_on then
    delete from game.friend where (asker, receiver) in ((v_me, v_other), (v_other, v_me));
    insert into game.block (player, other) values (v_me, v_other) on conflict do nothing;
  else
    delete from game.block where player = v_me and other = v_other;
  end if;
end $$;

create function public.get_friends() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return jsonb_build_object(
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'look', p.look, 'trophies', p.trophies,
        'seenAt', extract(epoch from p.seen_at),
        'unread', (select count(*) from game.message m where m.receiver = v_me and m.sender = p.id and not m.read),
        'last', (select jsonb_build_object('mine', m.sender = v_me, 'body', m.body, 'sticker', m.sticker, 'at', extract(epoch from m.created_at))
                 from game.message m where least(m.sender, m.receiver) = least(v_me, p.id) and greatest(m.sender, m.receiver) = greatest(v_me, p.id)
                 order by m.id desc limit 1)) order by p.seen_at desc), '[]'::jsonb)
      from game.friend f join game.player p on p.id = case when f.asker = v_me then f.receiver else f.asker end
      where f.accepted and v_me in (f.asker, f.receiver)),
    'incoming', (select coalesce(jsonb_agg(p.name order by f.created_at desc), '[]'::jsonb)
      from game.friend f join game.player p on p.id = f.asker where f.receiver = v_me and not f.accepted),
    'outgoing', (select coalesce(jsonb_agg(p.name order by f.created_at desc), '[]'::jsonb)
      from game.friend f join game.player p on p.id = f.receiver where f.asker = v_me and not f.accepted),
    'blocked', (select coalesce(jsonb_agg(p.name order by p.name), '[]'::jsonb)
      from game.block b join game.player p on p.id = b.other where b.player = v_me));
end $$;

-- As 100 últimas, da mais antiga para a mais nova. Abrir marca como lidas.
create function public.get_chat(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid := game.other_player(v_me, p_name);
begin
  if not game.are_friends(v_me, v_other) then perform game.fail('amigo-so'); end if;
  update game.message set read = true where receiver = v_me and sender = v_other and not read;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.sender = v_me, 'body', m.body, 'sticker', m.sticker,
      'at', extract(epoch from m.created_at)) order by m.id), '[]'::jsonb)
    from (select * from game.message where least(sender, receiver) = least(v_me, v_other) and greatest(sender, receiver) = greatest(v_me, v_other)
          order by id desc limit 100) m);
end $$;

create function public.send_message(p_name text, p_body text, p_sticker text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_other uuid := game.other_player(v_me, p_name);
  v_body text := btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', ' ', 'g')); v_sticker text;
begin
  perform game.lock_players(array[v_me]);
  if not game.are_friends(v_me, v_other) then perform game.fail('amigo-so'); end if;
  if length(v_body) > 300 then perform game.fail('texto-longo'); end if;
  select id into v_sticker from game.sticker where id = p_sticker;
  if v_body = '' and v_sticker is null then perform game.fail('texto-vazio'); end if;
  if (select count(*) from game.message where sender = v_me and created_at > game.clock() - interval '1 minute') >= 20 then
    perform game.fail('muitas-tentativas');
  end if;
  insert into game.message (sender, receiver, body, sticker, created_at) values (v_me, v_other, v_body, v_sticker, game.clock());
  -- Cada conversa guarda as 200 últimas.
  delete from game.message where least(sender, receiver) = least(v_me, v_other) and greatest(sender, receiver) = greatest(v_me, v_other)
    and id <= (select id from game.message where least(sender, receiver) = least(v_me, v_other) and greatest(sender, receiver) = greatest(v_me, v_other)
               order by id desc offset 200 limit 1);
end $$;

-- Comitê -------------------------------------------------------------------

create function public.get_committee() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', c.id,
      'votes', (select count(*) from game.vote v where v.candidate = c.id),
      'mine', exists (select 1 from game.vote v where v.candidate = c.id and v.player = v_me)) order by c.id), '[]'::jsonb)
    from game.candidate c where c.active);
end $$;

create function public.cast_vote(p_candidate integer, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  if p_on is not true then delete from game.vote where player = v_me and candidate = p_candidate; return; end if;
  if not exists (select 1 from game.candidate where id = p_candidate and active) then perform game.fail('voto-invalido'); end if;
  if (select count(*) from game.vote join game.candidate c on c.id = vote.candidate
      where vote.player = v_me and c.active and c.id <> p_candidate) >= game.rule_of('maxVotes') then
    perform game.fail('limite-de-votos');
  end if;
  insert into game.vote (player, candidate) values (v_me, p_candidate) on conflict do nothing;
end $$;

commit;
