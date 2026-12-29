-- Consulta leve que o site repete para saber, sem recarregar, se algo mudou: só lê e não mexe em nada.
begin;

create function public.get_pulse() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := game.session_user_id();
begin
  return (select jsonb_build_object(
      'notices', (select count(*) from game.notice where player = v_me and not read),
      'lastNotice', (select coalesce(max(id), 0) from game.notice where player = v_me),
      'received', count(*) filter (where receiver = v_me and status = 'aberta' and expires_at > game.clock()),
      'sent', count(*) filter (where sender = v_me and status = 'aberta' and expires_at > game.clock()),
      -- Muda quando qualquer troca recente entra, sai ou é respondida.
      'trades', coalesce(md5(string_agg(id || status, ',' order by id)), ''),
      'social', (select count(*) from game.message where receiver = v_me and not read)
        + (select count(*) from game.friend where receiver = v_me and not accepted))
    from game.offer
    where v_me in (sender, receiver) and (status = 'aberta' or created_at > game.clock() - interval '3 days'));
end $$;

revoke execute on function public.get_pulse() from public, anonymous, authenticated;
grant execute on function public.get_pulse() to authenticated;

commit;
