-- Moedas de presente para as próximas contas criadas. Cada linha vale para as `remaining` contas seguintes.
-- A tabela nasce vazia: quem decide o presente grava a linha no banco publicado.
begin;

create table game.welcome_gift (
  id integer generated always as identity primary key,
  coins integer not null check (coins > 0),
  remaining integer not null check (remaining >= 0),
  created_at timestamptz not null default now()
);
alter table game.welcome_gift enable row level security;

-- O update trava a linha: duas contas criadas ao mesmo tempo não gastam a mesma vaga.
-- Se o nome já estiver usado, a vaga volta junto com a transação.
create function game.give_welcome() returns trigger
language plpgsql set search_path = '' as $$
declare v_coins integer;
begin
  update game.welcome_gift set remaining = remaining - 1
    where id = (select id from game.welcome_gift where remaining > 0 order by id limit 1 for update)
    returning coins into v_coins;
  new.coins := new.coins + coalesce(v_coins, 0);
  return new;
end $$;
revoke execute on function game.give_welcome() from public, anonymous, authenticated;

create trigger player_welcome before insert on game.player
  for each row execute function game.give_welcome();

commit;
