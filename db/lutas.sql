-- Lutas vencidas e palpites certos dos últimos 30 dias, um por linha em JSON, para "npm run db:audit".
select to_jsonb(f) || jsonb_build_object('player_name', p.name)
from game.fight f join game.player p on p.id = f.player
where f.status = 'vitoria' and f.created_at > now() - interval '30 days'
order by f.created_at;

select jsonb_build_object('guess', true, 'id', g.id, 'player_name', p.name, 'created_at', g.created_at, 'version', g.version, 'seed', g.seed,
  'robot_a', g.side_a -> 'robot', 'robot_b', g.side_b -> 'robot', 'winner', g.winner)
from game.guess g join game.player p on p.id = g.player
where g.winner = g.pick and g.created_at > now() - interval '30 days'
order by g.created_at;
