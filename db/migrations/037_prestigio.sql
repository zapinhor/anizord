-- Prestígio: quem vence a campanha inteira pode recomeçá-la contra rivais mais fortes e ganha pontos
-- para uma árvore de bônus permanentes. Coleção, moedas, troféus e campeonato ficam como estão.
begin;

alter table game.player add column prestige integer not null default 0 check (prestige >= 0);

-- step: % a mais por nível. combat: vai junto com o robô para a luta.
create table game.perk (id text primary key, step integer not null check (step > 0), combat boolean not null);
create table game.perk_owned (
  player uuid not null references game.player (id),
  perk text not null references game.perk (id),
  level integer not null check (level > 0),
  primary key (player, perk)
);
alter table game.perk enable row level security;
alter table game.perk_owned enable row level security;

create function game.perk_factor(p_player uuid, p_perk text) returns numeric
language sql stable set search_path = '' as $$
  select 1 + coalesce((select owned.level * perk.step from game.perk_owned owned join game.perk on perk.id = owned.perk
    where owned.player = p_player and owned.perk = p_perk), 0) / 100.0
$$;

create function game.points_left(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  select (select prestige from game.player where id = p_player) * game.rule_of('prestigePoints')
    - coalesce((select sum(level) from game.perk_owned where player = p_player), 0)::integer
$$;

-- Bônus que entram no retrato do robô: {"boost": {"mao": 4}}, ou {} para quem não tem.
create function game.boost_of(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when count(*) = 0 then '{}'::jsonb else jsonb_build_object('boost', jsonb_object_agg(perk.id, owned.level * perk.step)) end
    from game.perk_owned owned join game.perk on perk.id = owned.perk
    where owned.player = p_player and perk.combat
$$;

-- O reforço dos rivais da campanha de quem já recomeçou.
create function game.rival_boost(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select case when p.prestige = 0 then '{}'::jsonb
    else jsonb_build_object('boost', (select jsonb_object_agg(perk.id, p.prestige * game.rule_of('prestigeRival')) from game.perk where combat)) end
    from game.player p where p.id = p_player
$$;

create function game.prestige_json(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('level', p.prestige, 'points', game.points_left(p.id),
    'perks', (select coalesce(jsonb_object_agg(perk, level), '{}'::jsonb) from game.perk_owned where player = p.id))
    from game.player p where p.id = p_player
$$;

create function public.start_prestige() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_level integer;
begin
  select prestige into v_level from game.player where id = v_me;
  if v_level >= game.rule_of('maxPrestige') then perform game.fail('prestigio-maximo'); end if;
  if exists (select 1 from game.npc where not exists (select 1 from game.campaign where player = v_me and campaign.stage = npc.stage)) then
    perform game.fail('campanha-incompleta');
  end if;
  -- Uma luta aberta valeria para a campanha nova.
  perform game.drop_fights(v_me);
  delete from game.campaign where player = v_me;
  update game.player set prestige = prestige + 1 where id = v_me returning prestige into v_level;
  perform game.announce('prestigio', v_me, jsonb_build_object('level', v_level));
  return jsonb_build_object('level', v_level);
end $$;

create function public.add_perk(p_perk text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_level integer;
begin
  if p_perk is null or not exists (select 1 from game.perk where id = p_perk) then perform game.fail('melhoria-invalida'); end if;
  if game.points_left(v_me) < 1 then perform game.fail('sem-pontos'); end if;
  insert into game.perk_owned as owned (player, perk, level) values (v_me, p_perk, 1)
    on conflict (player, perk) do update set level = owned.level + 1 returning level into v_level;
  if v_level > game.rule_of('perkMax') then perform game.fail('melhoria-maxima'); end if;
end $$;

-- Devolve todos os pontos, por moedas do jogo.
create function public.reset_perks() returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  if not exists (select 1 from game.perk_owned where player = v_me) then perform game.fail('sem-pontos'); end if;
  perform game.pay(v_me, game.rule_of('perkResetPrice'));
  delete from game.perk_owned where player = v_me;
end $$;

revoke execute on all functions in schema game from public;
revoke execute on function public.start_prestige(), public.add_perk(text), public.reset_perks() from public, anonymous, authenticated;
grant execute on function public.start_prestige(), public.add_perk(text), public.reset_perks() to authenticated;

commit;
