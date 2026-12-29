-- "Fundir todas" também pode juntar a brilhante que sobrou com a comum que sobrou, se o jogador aceitar o sorteio.
begin;

-- p_skip: cartas que o jogador deixou de fora, no formato "piloto:17".
-- p_mix: sem ele, brilhante só junta com brilhante e comum com comum, e nenhum brilho vai a sorteio.
drop function public.fuse_all(text[]);
create function public.fuse_all(p_skip text[] default null, p_mix boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_made uuid[]; v_all uuid[] := '{}'; v_best game.item;
begin
  for v_level in 1..4 loop
    with free as (
      select item.id, item.kind, item.ref, item.special, item.bound,
             row_number() over (partition by item.kind, item.ref, item.special order by item.created_at, item.id) as place,
             count(*) over (partition by item.kind, item.ref, item.special) / 2 as pairs
      from game.item
      where item.owner = v_me and item.kind <> 'coringa' and item.edition is null
        and item.level = v_level and not item.locked and not game.is_busy(item)
        and item.kind || ':' || item.ref <> all (coalesce(p_skip, '{}'))
    ), used as (
      select id, kind, ref, special, bound, special::text || (place - 1) % pairs as pair from free where place <= pairs * 2
      union all
      -- Sobra no máximo uma de cada: as duas sobras da mesma carta formam o último par.
      select id, kind, ref, special, bound, 'mistura' from (
        select free.*, count(*) over (partition by kind, ref) as alone from free where place > pairs * 2
      ) rest where p_mix is true and alone = 2
    ), gone as (
      delete from game.item where id in (select id from used)
    ), made as (
      insert into game.item (owner, kind, ref, level, bound, special)
        select v_me, kind, ref, v_level + 1, bool_or(bound),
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

revoke execute on function public.fuse_all(text[], boolean) from public, anonymous, authenticated;
grant execute on function public.fuse_all(text[], boolean) to authenticated;

commit;
