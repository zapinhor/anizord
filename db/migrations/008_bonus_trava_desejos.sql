-- Bônus por completar um set ou universo, trava de item e lista de desejos.
begin;

alter table game.item add column locked boolean not null default false;
alter table game.player add column seen_at timestamptz not null default now();

create table game.wish (
  player uuid not null references game.player (id),
  kind text not null check (kind in ('piloto', 'peca')),
  ref text not null,
  created_at timestamptz not null default now(),
  primary key (player, kind, ref)
);
create index wish_item on game.wish (kind, ref);
alter table game.wish enable row level security;
create index item_kind_ref on game.item (kind, ref);

-- O nível do bônus é o da carta mais fraca, contando a melhor cópia de cada uma.
create function game.bonus_of(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  with best as (
    select kind, ref, max(level) as level from game.item where owner = p_player group by kind, ref
  ), whole as (
    select game.rule_of('setBonus') as coins, min(best.level) as level
    from best join game.part on best.kind = 'peca' and part.ref = best.ref
    group by part.set_id having count(*) = 5
    union all
    select game.rule_of('universeBonus'), min(best.level)
    from best join game.pilot on best.kind = 'piloto' and pilot.id::text = best.ref and pilot.active
    group by pilot.anime_id
    having count(*) = (select count(*) from game.pilot every where every.active and every.anime_id = pilot.anime_id)
  )
  select coalesce(sum(coins * level), 0)::integer from whole
$$;

-- Só a melhor cópia de cada carta rende, senão a renda cresceria sem limite.
create or replace function game.income_of(p_player uuid) returns integer
language sql stable set search_path = '' as $$
  with best as (
    select kind, ref, max(level) as level from game.item where owner = p_player group by kind, ref
  )
  select coalesce(sum(income.coins), 0)::integer + game.bonus_of(p_player)
  from best
  left join game.pilot on best.kind = 'piloto' and pilot.id::text = best.ref
  join game.income on income.kind = best.kind
    and income.level = best.level
    and income.rarity = coalesce(pilot.rarity, 'peca')
$$;

create or replace function game.begin_turn() returns uuid
language plpgsql set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  perform game.lock_players(array[v_me]);
  perform game.settle(v_me);
  update game.player set seen_at = game.clock() where id = v_me;
  return v_me;
end $$;

-- A trava cai quando o item muda de dono, e item travado não pode sumir em fusão.
create function game.unlock_on_transfer() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.owner <> old.owner then new.locked := false; end if;
  return new;
end $$;
create trigger item_transfer before update of owner on game.item
  for each row execute function game.unlock_on_transfer();

create function game.keep_locked() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.locked then perform game.fail('item-travado'); end if;
  return old;
end $$;
create trigger item_locked before delete on game.item
  for each row execute function game.keep_locked();

-- Ninguém pode pedir um item travado. As propostas abertas que já pediam são canceladas.
create function public.set_lock(p_item uuid, p_locked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  if p_locked then
    update game.offer set status = 'cancelada'
      where receiver = v_me and status = 'aberta' and p_item = any (want);
  end if;
  perform game.begin_turn();
  update game.item set locked = p_locked is true where id = p_item and owner = v_me and auction_id is null;
  if not found then perform game.fail('itens-indisponiveis'); end if;
end $$;

create function public.set_wish(p_kind text, p_ref text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := game.begin_turn();
begin
  if p_on is not true then
    delete from game.wish where player = v_me and kind = p_kind and ref = p_ref;
    return;
  end if;
  if not exists (select 1 from game.pilot where p_kind = 'piloto' and active and id::text = p_ref)
     and not exists (select 1 from game.part where p_kind = 'peca' and ref = p_ref) then
    perform game.fail('itens-indisponiveis');
  end if;
  insert into game.wish (player, kind, ref) values (v_me, p_kind, p_ref) on conflict do nothing;
  if (select count(*) from game.wish where player = v_me) > game.rule_of('maxWishes') then
    perform game.fail('limite-de-desejos');
  end if;
end $$;

commit;
