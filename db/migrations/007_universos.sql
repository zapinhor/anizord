-- Universo fora da lista atual para de sair em sorteios, mas continua no banco:
-- quem já tem um piloto dele não perde nada. O catálogo decide quem está ativo.
alter table game.pilot add column active boolean not null default true;

create or replace function game.draw_pilot(p_anime integer) returns text
language sql volatile set search_path = '' as $$
  select id::text from game.pilot
  where active and (p_anime is null or anime_id = p_anime)
  order by -ln(1 - random()) / weight limit 1
$$;

create or replace function public.start_game(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id(); v_ref text; v_slot text;
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9_]{3,16}$' then perform game.fail('nome-invalido'); end if;
  if exists (select 1 from game.player where id = v_me) then perform game.fail('ja-comecou'); end if;
  begin
    insert into game.player (id, name, coins, last_cycle, trophies, robot_name)
      values (v_me, p_name, game.rule_of('startCoins'), game.current_cycle(), game.rule_of('startTrophies'), 'Mecha ' || p_name);
  exception when unique_violation then
    perform game.fail('nome-usado');
  end;

  for v_ref in
    (select id::text from game.pilot where active and rarity = 'comum' order by random() limit 6)
    union all
    (select id::text from game.pilot where active and rarity = 'raro' order by random() limit 2)
  loop
    perform game.give_item(v_me, 'piloto', v_ref, 1, true);
  end loop;
  for v_slot in select distinct slot from game.part loop
    select ref into v_ref from game.part where slot = v_slot order by random() limit 1;
    perform game.give_item(v_me, 'peca', v_ref, 1, true);
  end loop;

  -- O robô já sai montado, para dar para lutar no primeiro minuto.
  insert into game.robot_slot (player, slot, pilot_item, part_item)
  select v_me, part.slot, pilot.id, piece.id
  from (select item.id, item.ref, row_number() over (order by item.ref) as n
        from game.item where owner = v_me and kind = 'peca') piece
  join game.part on part.ref = piece.ref
  join (select item.id, row_number() over (order by random()) as n
        from game.item where owner = v_me and kind = 'piloto') pilot on pilot.n = piece.n;
  return public.get_state();
end $$;

create or replace function public.open_universe(p_anime integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_count integer; v_ref text; v_ids uuid[] := '{}';
begin
  if not exists (select 1 from game.pilot where active and anime_id = p_anime) then perform game.fail('universo-invalido'); end if;
  perform game.pay(v_me, game.rule_of('universePrice'));
  select count into v_count from game.universe_count order by -ln(1 - random()) / percent limit 1;
  for i in 1..v_count loop
    v_ref := game.draw_pilot(p_anime);
    v_ids := v_ids || game.give_item(v_me, 'piloto', v_ref, 1, false);
    if (select rarity from game.pilot where id::text = v_ref) = 'lendario' then
      perform game.announce('lendario', v_me, jsonb_build_object('ref', v_ref));
    end if;
  end loop;
  return jsonb_build_object('items', game.items_json(v_ids));
end $$;
