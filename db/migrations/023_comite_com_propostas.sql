-- Comitê com propostas: alguém sugere um personagem, todos votam, e a decisão sai por votos ou por prazo.
-- As funções antigas (get_committee e cast_vote) e game.vote saem na 025, depois que o site novo estiver no ar.
begin;

create table game.proposal (
  id bigint generated always as identity primary key,
  candidate integer not null references game.candidate (id),
  author uuid not null references game.player (id),
  status text not null default 'aberta' check (status in ('aberta', 'aprovada', 'recusada')),
  -- A mesa: quem mais tem cartas daquele anime na hora da sugestão. O voto deles vale o dobro.
  seats uuid[] not null default '{}',
  created_at timestamptz not null,
  closes_at timestamptz not null,
  closed_at timestamptz
);
-- Um personagem só tem uma proposta viva, e aprovado não volta.
create unique index proposal_candidate on game.proposal (candidate) where status <> 'recusada';
create index proposal_author on game.proposal (author, created_at);
create index proposal_open on game.proposal (closes_at) where status = 'aberta';

create table game.proposal_vote (
  proposal bigint not null references game.proposal (id),
  player uuid not null references game.player (id),
  choice text not null check (choice in ('sim', 'nao', 'abster')),
  paid boolean not null,
  created_at timestamptz not null,
  primary key (proposal, player)
);
create index proposal_vote_player on game.proposal_vote (player, created_at);

create table game.proposal_reaction (
  proposal bigint not null references game.proposal (id),
  player uuid not null references game.player (id),
  sticker text not null references game.sticker (id),
  primary key (proposal, player)
);
create index proposal_reaction_player on game.proposal_reaction (player);

-- Início do dia, em UTC, no relógio do jogo.
create function game.today() returns timestamptz
language sql volatile set search_path = '' as $$ select date_trunc('day', game.clock() at time zone 'utc') at time zone 'utc' $$;

create function game.seats_of(p_candidate integer) returns uuid[]
language sql stable set search_path = '' as $$
  select coalesce(array_agg(top.owner order by top.cards desc, top.owner), '{}') from (
    select item.owner, count(distinct item.ref) as cards
    from game.candidate
    join game.pilot on pilot.anime_id = candidate.anime_id and pilot.active
    join game.item on item.kind = 'piloto' and item.ref = pilot.id::text
    where candidate.id = p_candidate
    group by item.owner order by cards desc, item.owner limit game.rule_of('committeeSeats')
  ) top
$$;

create function game.weight_of(p_proposal bigint, p_choice text) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(case when v.player = any (p.seats) then 2 else 1 end), 0)::integer
  from game.proposal p join game.proposal_vote v on v.proposal = p.id
  where p.id = p_proposal and v.choice = p_choice
$$;

-- Fecha quem já tem votos bastantes ou passou do prazo. No prazo vale a maioria; empate recusa.
create function game.close_proposals(p_only bigint default null) returns void
language plpgsql set search_path = '' as $$
declare v_one game.proposal; v_yes integer; v_no integer; v_needed integer := game.rule_of('proposalVotes'); v_status text; v_name text;
begin
  for v_one in select * from game.proposal
    where status = 'aberta' and (id = p_only or closes_at <= game.clock()) order by id for update skip locked
  loop
    v_yes := game.weight_of(v_one.id, 'sim');
    v_no := game.weight_of(v_one.id, 'nao');
    if v_one.closes_at > game.clock() and greatest(v_yes, v_no) < v_needed then continue; end if;
    v_status := case when v_yes > v_no then 'aprovada' else 'recusada' end;
    update game.proposal set status = v_status, closed_at = least(game.clock(), v_one.closes_at) where id = v_one.id;
    select name into v_name from game.candidate where id = v_one.candidate;
    perform game.notify(v_one.author, 'sugestao-' || v_status, jsonb_build_object('name', v_name));
    if v_status = 'aprovada' then
      perform game.announce('comite', v_one.author, jsonb_build_object('candidate', v_one.candidate, 'name', v_name));
    end if;
  end loop;
end $$;

create function public.get_proposals() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  perform game.close_proposals();
  return jsonb_build_object(
    'needed', game.rule_of('proposalVotes'),
    'suggestionsLeft', greatest(0, game.rule_of('suggestionsPerDay') - (select count(*) from game.proposal where author = v_me and created_at >= game.today())),
    'paidLeft', greatest(0, game.rule_of('paidVotesPerDay') - (select count(*) from game.proposal_vote where player = v_me and paid and created_at >= game.today())),
    'proposals', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'candidate', p.candidate, 'status', p.status, 'author', author.name, 'mine', p.author = v_me,
        'createdAt', extract(epoch from p.created_at), 'closesAt', extract(epoch from p.closes_at), 'closedAt', extract(epoch from p.closed_at),
        'yes', game.weight_of(p.id, 'sim'), 'no', game.weight_of(p.id, 'nao'), 'abstain', game.weight_of(p.id, 'abster'),
        'choice', (select choice from game.proposal_vote where proposal = p.id and player = v_me),
        'seats', (select coalesce(jsonb_agg(jsonb_build_object('name', seat.name, 'look', seat.look, 'mine', seat.id = v_me,
            'voted', exists (select 1 from game.proposal_vote where proposal = p.id and player = seat.id)) order by array_position(p.seats, seat.id)), '[]'::jsonb)
          from game.player seat where seat.id = any (p.seats)),
        'reactions', (select coalesce(jsonb_object_agg(sticker, total), '{}'::jsonb)
          from (select sticker, count(*) as total from game.proposal_reaction where proposal = p.id group by sticker) counted),
        'reaction', (select sticker from game.proposal_reaction where proposal = p.id and player = v_me)
      ) order by p.status = 'aberta' desc, case when p.status = 'aberta' then p.closes_at end, p.closed_at desc, p.id), '[]'::jsonb)
      from (
        (select * from game.proposal where status = 'aberta' order by closes_at limit 60)
        union all
        (select * from game.proposal where status <> 'aberta' order by closed_at desc, id desc limit 40)
      ) p join game.player author on author.id = p.author));
end $$;

create function public.suggest_candidate(p_candidate integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_id bigint;
begin
  if not exists (select 1 from game.candidate where id = p_candidate and active) then perform game.fail('voto-invalido'); end if;
  if (select count(*) from game.proposal where author = v_me and created_at >= game.today()) >= game.rule_of('suggestionsPerDay') then
    perform game.fail('limite-de-sugestoes');
  end if;
  -- Recusado há pouco espera uns dias antes de voltar.
  if exists (select 1 from game.proposal where candidate = p_candidate
      and (status <> 'recusada' or closed_at > game.clock() - make_interval(days => game.rule_of('proposalReturnDays')))) then
    perform game.fail('sugestao-repetida');
  end if;
  insert into game.proposal (candidate, author, seats, created_at, closes_at)
    values (p_candidate, v_me, game.seats_of(p_candidate), game.clock(), game.clock() + make_interval(hours => game.rule_of('proposalHours')))
    on conflict do nothing returning id into v_id;
  if v_id is null then perform game.fail('sugestao-repetida'); end if;
  return jsonb_build_object('id', v_id);
end $$;

-- Dá para mudar de ideia enquanto está aberta. O pagamento sai uma vez por proposta, até o limite do dia.
create function public.vote_proposal(p_proposal bigint, p_choice text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_coins integer := 0;
begin
  if p_choice is null or p_choice not in ('sim', 'nao', 'abster') then perform game.fail('voto-invalido'); end if;
  perform game.close_proposals();
  perform 1 from game.proposal where id = p_proposal and status = 'aberta' for update;
  if not found then perform game.fail('votacao-encerrada'); end if;
  if exists (select 1 from game.proposal_vote where proposal = p_proposal and player = v_me) then
    update game.proposal_vote set choice = p_choice where proposal = p_proposal and player = v_me;
  else
    if (select count(*) from game.proposal_vote where player = v_me and paid and created_at >= game.today()) < game.rule_of('paidVotesPerDay') then
      v_coins := game.rule_of('voteCoins');
      update game.player set coins = coins + v_coins where id = v_me;
    end if;
    insert into game.proposal_vote (proposal, player, choice, paid, created_at) values (p_proposal, v_me, p_choice, v_coins > 0, game.clock());
  end if;
  perform game.close_proposals(p_proposal);
  return jsonb_build_object('coins', v_coins, 'status', (select status from game.proposal where id = p_proposal));
end $$;

-- Figurinha é só opinião: não conta voto. Nula, tira a que estava.
create function public.react_proposal(p_proposal bigint, p_sticker text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  if not exists (select 1 from game.proposal where id = p_proposal and status = 'aberta') then perform game.fail('votacao-encerrada'); end if;
  delete from game.proposal_reaction where proposal = p_proposal and player = v_me;
  if p_sticker is null then return; end if;
  if not exists (select 1 from game.sticker where id = p_sticker) then perform game.fail('inesperado'); end if;
  insert into game.proposal_reaction (proposal, player, sticker) values (p_proposal, v_me, p_sticker);
end $$;

-- Quem já tinha votado vira autor e eleitor da proposta do personagem.
insert into game.proposal (candidate, author, seats, created_at, closes_at)
  select distinct on (vote.candidate) vote.candidate, vote.player, game.seats_of(vote.candidate), vote.created_at, now() + interval '3 days'
  from game.vote join game.candidate on candidate.id = vote.candidate and candidate.active
  order by vote.candidate, vote.created_at;
insert into game.proposal_vote (proposal, player, choice, paid, created_at)
  select p.id, vote.player, 'sim', false, vote.created_at from game.vote join game.proposal p on p.candidate = vote.candidate;

commit;
