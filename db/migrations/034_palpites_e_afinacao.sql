-- Palpites: dizer quem vence a luta de dois robôs. Quem acerta afina uma arma, que bate mais forte para sempre.
begin;

-- Afinação da arma, em % a mais de força.
alter table game.item add column tune smallint not null default 0 check (tune between 0 and 100);

create table game.guess (
  id uuid primary key default gen_random_uuid(),
  player uuid not null references game.player (id),
  -- Cada lado: {"robot": ..., "player": nome} ou {"robot": ..., "league": 1, "round": 2}
  side_a jsonb not null,
  side_b jsonb not null,
  seed integer not null,
  version integer not null,
  cycle bigint not null,
  pick text check (pick in ('a', 'b')),
  -- Sem chave estrangeira: a arma pode ser fundida ou vendida depois.
  item uuid,
  winner text check (winner in ('a', 'b')),
  bonus integer not null default 0,
  created_at timestamptz not null default now()
);
create index guess_player on game.guess (player, cycle);
create unique index guess_open on game.guess (player) where winner is null;
alter table game.guess enable row level security;

-- Dois robôs da mesma liga. Às vezes, dois de jogadores.
create function game.draw_guess(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare v_sides jsonb[]; v_league integer;
begin
  if random() < 0.25 then
    select array_agg(jsonb_build_object('player', one.name, 'robot', one.robot)) into v_sides from (
      select p.name, game.snapshot(p.id) as robot from game.player p
      where p.id <> p_player and (select count(*) from game.robot_slot s where s.player = p.id) = 5 order by random() limit 2) one;
  end if;
  if coalesce(cardinality(v_sides), 0) < 2 then
    select league into v_league from game.cup_league order by random() limit 1;
    select array_agg(jsonb_build_object('league', one.league, 'round', one.round, 'robot', one.robot)) into v_sides from (
      select * from game.cup_robot where league = v_league order by random() limit 2) one;
  end if;
  insert into game.guess (player, side_a, side_b, seed, version, cycle)
    values (p_player, v_sides[1], v_sides[2], floor(random() * 2147483647)::integer, game.rule_of('battleVersion'), game.current_cycle());
end $$;

create function game.guesses_left(p_player uuid) returns integer
language sql volatile set search_path = '' as $$
  select greatest(0, game.rule_of('guessesPerCycle') - count(*))::integer
    from game.guess where player = p_player and cycle = game.current_cycle() and pick is not null
$$;

-- A semente só aparece depois do palpite: com ela dá para calcular a luta antes.
create function public.get_guess() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_guess game.guess; v_left integer := game.guesses_left(v_me);
begin
  if v_left > 0 and not exists (select 1 from game.guess where player = v_me and winner is null) then
    perform game.draw_guess(v_me);
  end if;
  select * into v_guess from game.guess where player = v_me and winner is null;
  if v_guess.pick is null and v_left = 0 then v_guess := null; end if;
  return jsonb_build_object('left', v_left, 'guess', case when v_guess.id is not null then jsonb_build_object(
    'id', v_guess.id, 'a', v_guess.side_a, 'b', v_guess.side_b, 'pick', v_guess.pick, 'item', v_guess.item,
    'version', v_guess.version, 'seed', case when v_guess.pick is not null then v_guess.seed end) end);
end $$;

create function public.place_guess(p_guess uuid, p_item uuid, p_pick text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_guess game.guess; v_tune integer;
begin
  select * into v_guess from game.guess where id = p_guess and player = v_me for update;
  if not found or v_guess.pick is not null or p_pick is null or p_pick not in ('a', 'b') or game.guesses_left(v_me) = 0 then
    perform game.fail('palpite-encerrado');
  end if;
  select tune into v_tune from game.item where id = p_item and owner = v_me and kind = 'arma' and auction_id is null;
  if not found then perform game.fail('itens-indisponiveis'); end if;
  if v_tune >= game.rule_of('maxTune') then perform game.fail('afinacao-maxima'); end if;
  update game.guess set pick = p_pick, item = p_item, cycle = game.current_cycle(), version = game.rule_of('battleVersion')
    where id = p_guess returning * into v_guess;
  return jsonb_build_object('seed', v_guess.seed, 'version', v_guess.version);
end $$;

-- Como nas lutas, o navegador calcula e "npm run db:audit" refaz as contas.
create function public.finish_guess(p_guess uuid, p_winner text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_guess game.guess; v_before integer; v_after integer;
begin
  select * into v_guess from game.guess where id = p_guess and player = v_me for update;
  if not found or v_guess.pick is null or v_guess.winner is not null or p_winner is null or p_winner not in ('a', 'b') then
    perform game.fail('palpite-encerrado');
  end if;
  if p_winner = v_guess.pick then
    select tune into v_before from game.item where id = v_guess.item and owner = v_me for update;
    if found then
      update game.item set tune = least(game.rule_of('maxTune'), tune + 1 + floor(random() * game.rule_of('tuneStep'))::integer)
        where id = v_guess.item returning tune into v_after;
    end if;
  end if;
  update game.guess set winner = p_winner, bonus = coalesce(v_after - v_before, 0) where id = p_guess;
  return jsonb_build_object('right', p_winner = v_guess.pick, 'bonus', coalesce(v_after - v_before, 0), 'tune', v_after);
end $$;

-- A afinação aparece na carta, vai para a luta e sobrevive à fusão. ----------

create or replace function game.item_json(p_item game.item) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_item.id, 'kind', p_item.kind, 'ref', p_item.ref, 'level', p_item.level, 'tune', p_item.tune,
    'special', p_item.special, 'edition', p_item.edition, 'bound', p_item.bound, 'locked', p_item.locked,
    'restUntil', case when p_item.rest_until > game.clock() then extract(epoch from p_item.rest_until) end,
    'busy', case
      when p_item.auction_id is not null then 'leilao'
      when p_item.gig_id is not null then 'bico'
      when p_item.post is not null then 'posto'
      when game.is_busy(p_item) then 'robo'
    end)
$$;

create or replace function game.snapshot(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when count(*) = 5 then jsonb_build_object(
    'name', (select robot_name from game.player where id = p_player),
    'slots', jsonb_object_agg(s.slot, jsonb_strip_nulls(jsonb_build_object(
      'pilot', pilot.ref::integer, 'pilotLevel', pilot.level,
      'part', part.ref, 'partLevel', part.level, 'partEdition', part.edition,
      'weapon', weapon.ref, 'weaponLevel', weapon.level, 'weaponEdition', weapon.edition, 'weaponTune', nullif(weapon.tune, 0)))))
  end
  from game.robot_slot s
  join game.item pilot on pilot.id = s.pilot_item
  join game.item part on part.id = s.part_item
  left join game.item weapon on weapon.id = s.weapon_item
  where s.player = p_player
$$;

revoke execute on all functions in schema game from public;
revoke execute on function public.get_guess(), public.place_guess(uuid, uuid, text), public.finish_guess(uuid, text) from public, anonymous, authenticated;
grant execute on function public.get_guess(), public.place_guess(uuid, uuid, text), public.finish_guess(uuid, text) to authenticated;

commit;
