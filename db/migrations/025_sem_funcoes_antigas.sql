-- O site recebe o ciclo com claim_cycle e abre as caixas com open_packs; o comitê usa propostas.
-- Aplicar depois que ele estiver publicado. game.vote fica guardada: os votos dela já viraram propostas na 023.
begin;

drop function public.open_cycle_box();
drop function public.get_committee();
drop function public.cast_vote(integer, boolean);

commit;
