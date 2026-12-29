-- O site só compra com buy_packs e abre com open_packs. Aplicar depois que ele estiver publicado.
begin;

drop function public.open_pilot_pack(text);
drop function public.open_part_pack(text);

commit;
