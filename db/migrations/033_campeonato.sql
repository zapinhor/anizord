-- Campeonato: lutas emendadas até perder. Vencer todas da liga promove na hora. A temporada dura uma semana.
begin;

create table game.cup_league (
  league integer primary key check (league > 0),
  rounds integer not null check (rounds > 0),
  coins integer not null check (coins >= 0),
  -- Prêmio de quem passa: [{"kind": "arma", "pack": "geral", "count": 1}]
  prize jsonb not null
);
create table game.cup_robot (
  league integer not null references game.cup_league (league),
  round integer not null check (round > 0),
  robot jsonb not null,
  primary key (league, round)
);

-- run: vitórias da sequência aberta; 0 é sem sequência. best: a melhor da liga atual.
create table game.cup (
  player uuid primary key references game.player (id),
  season bigint not null,
  league integer not null default 1,
  run integer not null default 0 check (run >= 0),
  best integer not null default 0,
  champion boolean not null default false,
  day bigint not null,
  used integer not null default 0
);
create index cup_table on game.cup (season, league desc, best desc);
alter table game.cup_league enable row level security;
alter table game.cup_robot enable row level security;
alter table game.cup enable row level security;

create function game.cup_day() returns bigint
language sql volatile set search_path = '' as $$ select floor(extract(epoch from game.clock()) / 86400)::bigint $$;

-- Semanas que viram na segunda-feira, à meia-noite do horário universal. O dia 0 foi uma quinta.
create function game.cup_season() returns bigint
language sql volatile set search_path = '' as $$ select (game.cup_day() + 3) / 7 $$;

-- A situação do jogador, já com a virada do dia e da temporada. Cada temporada que passa desce uma liga.
create function game.cup_of(p_player uuid) returns game.cup
language plpgsql set search_path = '' as $$
declare v_cup game.cup; v_season bigint := game.cup_season(); v_day bigint := game.cup_day();
begin
  insert into game.cup (player, season, day) values (p_player, v_season, v_day) on conflict do nothing;
  update game.cup set league = greatest(1, league - (v_season - season))::integer, season = v_season, run = 0, best = 0, champion = false
    where player = p_player and season < v_season;
  update game.cup set used = 0, day = v_day where player = p_player and day < v_day;
  select * into v_cup from game.cup where player = p_player;
  return v_cup;
end $$;

-- Robô de outro jogador da liga, desde que o nível médio dele caiba nela.
create function game.cup_guest(p_player uuid, p_league integer) returns uuid
language sql volatile set search_path = '' as $$
  select cup.player from game.cup
  join game.robot_slot s on s.player = cup.player
  join game.item on item.id in (s.pilot_item, s.part_item, s.weapon_item)
  where cup.league = p_league and cup.player <> p_player
  group by cup.player having avg(item.level) <= p_league + 0.5 and count(distinct s.slot) = 5
  order by random() limit 1
$$;

create function public.get_cup() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_cup game.cup;
begin
  v_cup := game.cup_of(v_me);
  return jsonb_build_object(
    'league', v_cup.league, 'run', v_cup.run, 'best', v_cup.best, 'champion', v_cup.champion,
    'runsLeft', greatest(0, game.rule_of('cupRunsPerDay') - v_cup.used),
    'renewsAt', (v_cup.day + 1) * 86400, 'endsAt', ((v_cup.season + 1) * 7 - 3) * 86400,
    'table', (select coalesce(jsonb_agg(jsonb_build_object('name', top.name, 'league', top.league, 'best', top.best,
        'champion', top.champion, 'mine', top.player = v_me) order by top.place), '[]'::jsonb)
      from (select cup.*, p.name, row_number() over (order by cup.league desc, cup.champion desc, cup.best desc, p.trophies desc, p.name) as place
            from game.cup join game.player p on p.id = cup.player where cup.season = v_cup.season order by place limit 20) top));
end $$;

-- A derrota é cobrada no começo: a sequência zera aqui e volta, com mais uma, se a luta for vencida.
create function public.start_cup() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn(); v_cup game.cup; v_mine jsonb; v_theirs jsonb; v_other uuid; v_name text; v_id uuid; v_rounds integer;
  v_seed integer := floor(random() * 2147483647)::integer;
begin
  v_mine := game.snapshot(v_me);
  if v_mine is null then perform game.fail('robo-incompleto'); end if;
  perform game.drop_fights(v_me);
  v_cup := game.cup_of(v_me);
  if v_cup.run = 0 then
    if v_cup.used >= game.rule_of('cupRunsPerDay') then perform game.fail('sem-entradas'); end if;
    update game.cup set used = used + 1 where player = v_me;
  else
    update game.cup set run = 0 where player = v_me;
  end if;
  select rounds into v_rounds from game.cup_league where league = v_cup.league;
  if random() * 100 < game.rule_of('cupGuestPercent') then v_other := game.cup_guest(v_me, v_cup.league); end if;
  if v_other is not null then
    v_theirs := game.snapshot(v_other);
    select name into v_name from game.player where id = v_other;
  else
    select robot into v_theirs from game.cup_robot where league = v_cup.league and round = v_cup.run + 1;
  end if;
  insert into game.fight (player, opponent, seed, version, robot_a, robot_b, cycle, streak, cup)
    values (v_me, v_other, v_seed, game.rule_of('battleVersion'), v_mine, v_theirs, game.current_cycle(), v_cup.run, v_cup.league)
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'seed', v_seed, 'stage', null, 'version', game.rule_of('battleVersion'),
    'mine', v_mine, 'theirs', v_theirs, 'npc', null, 'opponent', v_name, 'opponentTrophies', null,
    'cup', jsonb_build_object('league', v_cup.league, 'round', v_cup.run + 1, 'rounds', v_rounds));
end $$;

create function game.finish_cup(p_fight game.fight, p_won boolean) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_cup game.cup := game.cup_of(p_fight.player); v_league game.cup_league; v_prize jsonb;
  v_run integer := p_fight.streak + case when p_won then 1 else 0 end; v_over boolean := true; v_new boolean := false;
begin
  select * into v_league from game.cup_league where league = p_fight.cup;
  -- Se a temporada virou no meio da luta, as moedas valem e a sequência não.
  if p_won and v_cup.league = p_fight.cup then
    if v_run < v_league.rounds then
      update game.cup set run = v_run, best = greatest(best, v_run) where player = p_fight.player;
      v_over := false;
    else
      -- Passou da liga. Na última, vira campeão, e o prêmio sai uma vez por temporada.
      v_new := not v_cup.champion;
      if exists (select 1 from game.cup_league where league = v_cup.league + 1) then
        update game.cup set league = league + 1, run = 0, best = 0 where player = p_fight.player;
      else
        update game.cup set champion = true, run = 0, best = v_run where player = p_fight.player;
      end if;
    end if;
  end if;
  if v_new then
    for v_prize in select value from jsonb_array_elements(v_league.prize) loop
      if v_prize ->> 'kind' = 'coringa' then
        for i in 1..(v_prize ->> 'count')::integer loop
          perform game.give_item(p_fight.player, 'coringa', v_prize ->> 'pack', 1, false);
        end loop;
      else
        perform game.add_stock(p_fight.player, v_prize ->> 'kind', v_prize ->> 'pack', (v_prize ->> 'count')::integer);
      end if;
    end loop;
    perform game.announce('campeonato', p_fight.player, jsonb_build_object('league', v_league.league));
  end if;
  return jsonb_build_object('coins', case when p_won then v_league.coins else 0 end, 'league', v_league.league, 'run', v_run,
    'rounds', v_league.rounds, 'over', v_over, 'promoted', v_new, 'prize', case when v_new then v_league.prize else '[]'::jsonb end);
end $$;

revoke execute on all functions in schema game from public;
revoke execute on function public.get_cup(), public.start_cup() from public, anonymous, authenticated;
grant execute on function public.get_cup(), public.start_cup() to authenticated;

commit;
