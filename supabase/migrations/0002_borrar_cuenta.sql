-- Borrar la propia cuenta (Ley 25.326: derecho a pedir que se borren los datos). Lo usa "Borrar mi cuenta" en Mi
-- cartera. Borra solo al usuario que la llama (auth.uid(), que sale de su sesión: no recibe ningún parámetro) y su
-- cartera se va con él, porque las tres tablas de 0001_cartera.sql tienen "on delete cascade".
-- security definer porque el rol de los usuarios (authenticated) no puede tocar auth.users; search_path vacío para
-- que nadie pueda colar otra tabla con el mismo nombre.
create or replace function public.borrar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Hace falta una sesión para borrar la cuenta' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- Solo la pueden llamar los usuarios con sesión.
revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
