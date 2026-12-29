-- Sorteios por poder ou atributo, com cartas de qualquer anime ou set, no lugar de universos e caixas de set.
-- As funções que abrem os pacotes estão em 012.
begin;

drop function public.open_universe(integer);
drop function public.open_box(text);
drop function game.draw_pilot(integer);

-- A raridade sai primeiro, pela chance dela, e depois um piloto daquela raridade.
-- Assim a chance de um lendário não muda quando entram personagens novos.
create function game.draw_pilot(p_class text) returns text
language sql volatile set search_path = '' as $$
  select id::text from (
    select id, weight::float8 / count(*) over (partition by rarity) as share
    from game.pilot where active and (p_class is null or class = p_class)
  ) pool
  order by -ln(1 - random()) / share limit 1
$$;

-- Peças que saem em cada caixa. O peso são os pontos do atributo que a caixa promete.
create table game.part_pack (
  pack text not null,
  ref text not null references game.part (ref),
  weight integer not null check (weight > 0),
  primary key (pack, ref)
);
alter table game.part_pack enable row level security;

revoke all on game.part_pack from public;
revoke execute on all functions in schema game from public;

commit;
