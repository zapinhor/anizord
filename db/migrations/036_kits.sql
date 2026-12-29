-- Kits de ferramentas: cada um melhora uma carta para sempre. Ataque na arma, casco no tronco, energia na cabeça.
-- A melhora usa a mesma coluna e o mesmo limite da afinação dos palpites.
begin;

create table game.kit_stock (
  player uuid not null references game.player (id),
  kit text not null check (kit in ('ataque', 'casco', 'energia')),
  count integer not null check (count >= 0),
  primary key (player, kit)
);
alter table game.kit_stock enable row level security;

alter table game.player
  add column kit_day bigint not null default 0,
  add column kits_bought integer not null default 0 check (kits_bought >= 0);

create function game.add_kit(p_player uuid, p_kit text, p_count integer) returns void
language sql set search_path = '' as $$
  insert into game.kit_stock as s (player, kit, count) values (p_player, p_kit, p_count)
    on conflict (player, kit) do update set count = s.count + excluded.count
$$;

-- Kit da primeira vitória em cada fase da campanha.
create function game.stage_kit(p_stage integer) returns text
language sql immutable set search_path = '' as $$
  select (array['ataque', 'casco', 'energia'])[(p_stage - 1) % 3 + 1]
$$;

-- Kit que serve na carta. Nulo: nenhum serve.
create function game.kit_for(p_item game.item) returns text
language sql stable set search_path = '' as $$
  select case p_item.kind
    when 'arma' then 'ataque'
    when 'peca' then (select case part.slot when 'tronco' then 'casco' when 'cabeca' then 'energia' end from game.part where part.ref = p_item.ref)
  end
$$;

create function game.kits_left(p_player uuid) returns integer
language sql volatile set search_path = '' as $$
  select greatest(0, game.rule_of('kitsPerDay') - case when kit_day = game.cup_day() then kits_bought else 0 end)
    from game.player where id = p_player
$$;

create function public.buy_kits(p_kit text, p_count integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn(); v_left integer := game.kits_left(v_me);
begin
  if p_kit is null or p_kit not in ('ataque', 'casco', 'energia') or p_count is null or p_count < 1 then perform game.fail('kit-invalido'); end if;
  if p_count > v_left then perform game.fail('sem-kits-hoje'); end if;
  perform game.pay(v_me, game.rule_of('kitPrice') * p_count);
  update game.player set kit_day = game.cup_day(), kits_bought = game.rule_of('kitsPerDay') - v_left + p_count where id = v_me;
  perform game.add_kit(v_me, p_kit, p_count);
end $$;

-- Usa até p_count kits na carta. O que passaria do limite não é gasto.
create function public.use_kits(p_item uuid, p_count integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := game.begin_turn(); v_item game.item; v_kit text; v_used integer; v_tune integer;
  v_max integer := game.rule_of('maxTune'); v_step integer := game.rule_of('kitStep');
begin
  if p_count is null or p_count < 1 then perform game.fail('kit-invalido'); end if;
  select * into v_item from game.item where id = p_item and owner = v_me and auction_id is null for update;
  if not found then perform game.fail('itens-indisponiveis'); end if;
  v_kit := game.kit_for(v_item);
  if v_kit is null then perform game.fail('kit-invalido'); end if;
  if v_item.tune >= v_max then perform game.fail('afinacao-maxima'); end if;
  v_used := least(p_count, ceil((v_max - v_item.tune)::numeric / v_step)::integer);
  update game.kit_stock set count = count - v_used where player = v_me and kit = v_kit and count >= v_used;
  if not found then perform game.fail('sem-kits'); end if;
  update game.item set tune = least(v_max, tune + v_step * v_used) where id = p_item returning tune into v_tune;
  return jsonb_build_object('tune', v_tune, 'used', v_used);
end $$;

-- Quem já venceu fases da campanha recebe os kits delas.
insert into game.kit_stock (player, kit, count)
  select player, game.stage_kit(stage), count(*)::integer from game.campaign group by 1, 2;

revoke execute on all functions in schema game from public;
revoke execute on function public.buy_kits(text, integer), public.use_kits(uuid, integer) from public, anonymous, authenticated;
grant execute on function public.buy_kits(text, integer), public.use_kits(uuid, integer) to authenticated;

commit;
