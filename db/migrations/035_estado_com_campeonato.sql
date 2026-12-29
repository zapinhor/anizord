-- A fusão guarda a afinação da arma, e o estado do jogo traz série, defesa, campeonato e palpites.
begin;

create or replace function public.fuse(p_items uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn();
  v_kinds integer; v_levels integer; v_refs integer; v_total integer; v_done integer;
  v_wild integer; v_molds integer; v_edition text; v_shiny integer;
  v_kind text; v_level integer; v_ref text; v_bound boolean; v_special boolean; v_new uuid; v_tune integer;
begin
  perform game.take_items(v_me, p_items, false);
  select count(distinct kind), count(distinct level), count(distinct ref), count(*), count(edition),
         min(kind), min(level), min(ref), count(*) filter (where special), max(tune)
    into v_kinds, v_levels, v_refs, v_total, v_done, v_kind, v_level, v_ref, v_shiny, v_tune
    from game.item where id = any (p_items) and kind <> 'coringa';
  select count(*) filter (where kind = 'coringa' and ref = 'coringa'),
         count(*) filter (where kind = 'coringa' and ref <> 'coringa'),
         min(ref) filter (where kind = 'coringa' and ref <> 'coringa'), bool_or(bound)
    into v_wild, v_molds, v_edition, v_bound
    from game.item where id = any (p_items);
  if v_kinds <> 1 or v_levels <> 1 or v_done > 0 or not (
    (v_wild = 0 and v_molds = 0 and v_total = 2 and v_refs = 1)
    or (v_wild = 0 and v_molds = 0 and v_total = 3 and v_refs = 3)
    or (v_total = 1 and v_molds = 0 and v_wild = v_level)
    or (v_total = 1 and v_molds = 1 and v_wild = 0)
  ) then
    perform game.fail('fusao-invalida');
  end if;

  if v_molds = 1 then
    if v_level <> (select level from game.edition where id = v_edition) then perform game.fail('coringa-nivel'); end if;
    delete from game.item where id = any (p_items);
    v_new := game.give_item(v_me, v_kind, v_ref, v_level, v_bound, false, v_edition);
    update game.item set tune = v_tune where id = v_new and v_tune > 0;
    perform game.announce('especial', v_me, jsonb_build_object('kind', v_kind, 'ref', v_ref, 'edition', v_edition));
    return jsonb_build_object('items', game.items_json(array[v_new]));
  end if;

  if v_level >= 5 then perform game.fail('nivel-maximo'); end if;
  if v_total = 3 then
    v_tune := 0; -- a carta nova é outra
    if v_kind = 'piloto' then v_ref := game.draw_pilot(null);
    elsif v_kind = 'arma' then v_ref := game.draw_weapon(null);
    else select ref into v_ref from game.part order by random() limit 1;
    end if;
  end if;
  v_special := case
    when v_shiny = v_total then true
    when v_shiny = 0 then false
    when v_total = 2 then random() * 100 < game.rule_of('shinyFusePercent')
    else random() * v_total < v_shiny end;
  delete from game.item where id = any (p_items);
  v_new := game.give_item(v_me, v_kind, v_ref, v_level + 1, v_bound, v_special);
  update game.item set tune = v_tune where id = v_new and v_tune > 0;
  if v_level + 1 >= 3 then
    perform game.announce('fusao', v_me, jsonb_build_object('kind', v_kind, 'ref', v_ref, 'level', v_level + 1));
  end if;
  return jsonb_build_object('items', game.items_json(array[v_new]));
end $$;

create or replace function public.fuse_all(p_skip text[] default null, p_mix boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_made uuid[]; v_all uuid[] := '{}'; v_best game.item;
begin
  for v_level in 1..4 loop
    with free as (
      select item.id, item.kind, item.ref, item.special, item.bound, item.tune,
             row_number() over (partition by item.kind, item.ref, item.special order by item.created_at, item.id) as place,
             count(*) over (partition by item.kind, item.ref, item.special) / 2 as pairs
      from game.item
      where item.owner = v_me and item.kind <> 'coringa' and item.edition is null
        and item.level = v_level and not item.locked and not game.is_busy(item)
        and item.kind || ':' || item.ref <> all (coalesce(p_skip, '{}'))
    ), used as (
      select id, kind, ref, special, bound, tune, special::text || (place - 1) % pairs as pair from free where place <= pairs * 2
      union all
      -- Sobra no máximo uma de cada: as duas sobras da mesma carta formam o último par.
      select id, kind, ref, special, bound, tune, 'mistura' from (
        select free.*, count(*) over (partition by kind, ref) as alone from free where place > pairs * 2
      ) rest where p_mix is true and alone = 2
    ), gone as (
      delete from game.item where id in (select id from used)
    ), made as (
      insert into game.item (owner, kind, ref, level, bound, tune, special)
        select v_me, kind, ref, v_level + 1, bool_or(bound), max(tune),
               bool_and(special) or (bool_or(special) and random() * 100 < game.rule_of('shinyFusePercent'))
        from used group by kind, ref, pair
        returning id
    )
    select coalesce(array_agg(id), '{}') into v_made from made;
    v_all := v_all || v_made;
  end loop;
  if cardinality(v_all) = 0 then perform game.fail('nada-a-fundir'); end if;

  -- Uma notícia só, da melhor carta, para não encher o mural.
  select * into v_best from game.item where id = any (v_all) and level >= 3 order by level desc, kind desc, ref limit 1;
  if found then
    perform game.announce('fusao', v_me, jsonb_build_object('kind', v_best.kind, 'ref', v_best.ref, 'level', v_best.level));
  end if;
  return jsonb_build_object('count', cardinality(v_all), 'items', game.items_json(v_all));
end $$;

create or replace function public.get_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_player game.player; v_cycle bigint;
begin
  perform game.close_auctions();
  if not exists (select 1 from game.player where id = v_me) then return null; end if;
  perform game.begin_turn();
  perform game.collect_defense(v_me);
  perform game.check_medals(v_me);
  perform game.close_proposals();
  select * into v_player from game.player where id = v_me;
  v_cycle := game.current_cycle();
  return jsonb_build_object(
    'now', extract(epoch from game.clock()),
    'nextCycleAt', (v_cycle + 1) * game.rule_of('cycleSeconds'),
    'player', jsonb_build_object(
      'name', v_player.name, 'coins', v_player.coins, 'pending', v_player.pending,
      'income', game.income_of(v_me), 'boxes', v_player.boxes, 'pity', v_player.pity, 'trophies', v_player.trophies,
      'wins', v_player.wins, 'losses', v_player.losses, 'pilotWins', v_player.pilot_wins,
      'streak', v_player.streak, 'bestStreak', v_player.best_streak, 'crowns', v_player.crowns,
      'paidFightsLeft', greatest(0, game.rule_of('paidFightsPerCycle') - game.paid_fights(v_me, v_cycle))),
    'defense', (select jsonb_build_object('count', count(*), 'coins', coalesce(sum(defense_coins), 0))
                from game.fight where opponent = v_me and cycle = v_cycle and defense_coins > 0),
    'cupRunsLeft', greatest(0, game.rule_of('cupRunsPerDay') - coalesce((select used from game.cup where player = v_me and day = game.cup_day()), 0)),
    'guessesLeft', game.guesses_left(v_me),
    'items', (select coalesce(jsonb_agg(game.item_json(item) order by item.created_at desc, item.id), '[]'::jsonb)
              from game.item where owner = v_me),
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'pack', pack, 'count', count) order by kind, pack), '[]'::jsonb)
              from game.stock where player = v_me),
    'robot', jsonb_build_object('name', v_player.robot_name, 'slots', (
      select coalesce(jsonb_object_agg(slot, jsonb_strip_nulls(jsonb_build_object('pilot', pilot_item, 'part', part_item, 'weapon', weapon_item))), '{}'::jsonb)
      from game.robot_slot where player = v_me)),
    'campaign', (select coalesce(jsonb_agg(stage order by stage), '[]'::jsonb) from game.campaign where player = v_me),
    'offersWaiting', (select count(*) from game.offer where receiver = v_me and status = 'aberta' and expires_at > game.clock()),
    'notices', (select count(*) from game.notice where player = v_me and not read),
    'social', (select count(*) from game.message where receiver = v_me and not read)
      + (select count(*) from game.friend where receiver = v_me and not accepted),
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'ref', ref) order by created_at), '[]'::jsonb)
               from game.wish where player = v_me),
    'gigs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'job', job, 'level', level,
               'endsAt', extract(epoch from ends_at)) order by created_at), '[]'::jsonb)
             from game.gig where player = v_me and status = 'ativo'),
    'committee', (select count(*) from game.proposal p where p.status = 'aberta'
      and not exists (select 1 from game.proposal_vote v where v.proposal = p.id and v.player = v_me)),
    'posts', (select coalesce(jsonb_agg(jsonb_build_object('post', post.id, 'level', stage.level, 'points', stage.points,
        'goal', game.post_goal(post.goal, stage.level), 'rate', game.post_rate(v_me, post.id, stage.level),
        'crew', (select coalesce(jsonb_object_agg(item.post_slot, item.id), '{}'::jsonb) from game.item where item.owner = v_me and item.post = post.id)) order by post.goal, post.id), '[]'::jsonb)
      from game.post
      left join game.post_progress mine on mine.player = v_me and mine.post = post.id
      cross join lateral (select coalesce(mine.level, 1)::integer as level, coalesce(mine.points, 0) as points) stage));
end $$;

revoke execute on all functions in schema game from public;

commit;
