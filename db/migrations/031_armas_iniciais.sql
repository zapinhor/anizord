-- Quem já jogava ganha as mesmas armas de quem começa agora, já presas no robô.
-- Rode depois do catálogo, que traz as armas, e com o site novo no ar. Rodar de novo não dá nada a mais.
begin;

select game.arm_robot(id) from game.player;

commit;
