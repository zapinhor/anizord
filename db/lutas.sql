-- Lutas de ranking e de campanha dos últimos 30 dias, uma por linha em JSON, para "npm run db:audit".
select to_jsonb(f) || jsonb_build_object('player_name', p.name)
from game.fight f join game.player p on p.id = f.player
where f.status = 'vitoria' and f.created_at > now() - interval '30 days'
order by f.created_at;
