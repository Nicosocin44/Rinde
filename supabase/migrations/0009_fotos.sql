-- Cargar la cartera con fotos (Rinde Pro): cuántas fotos leyó la IA para cada usuario cada día (hora de Argentina).
-- Las fotos no se guardan: solo este contador. Lo lee y lo escribe el servidor (con la clave secreta), para que nadie
-- se suba el cupo desde el navegador. Igual que rindecito_uso.
create table if not exists public.fotos_uso (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null,
  fotos integer not null default 0 check (fotos >= 0),
  primary key (user_id, dia)
);
create index if not exists fotos_uso_dia on public.fotos_uso (dia);

alter table public.fotos_uso enable row level security;
revoke all on public.fotos_uso from anon, authenticated;

-- Anota una foto si quedan en el cupo del usuario y en el tope total del día (el freno de gasto de todo el sitio).
-- Devuelve cuántas lleva el usuario ese día con esta, -1 si ya usó su cupo o -2 si se llegó al tope total.
create or replace function public.fotos_usar(p_user uuid, p_dia date, p_tope integer, p_tope_total integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_usadas integer;
begin
  perform pg_advisory_xact_lock(hashtext('fotos:' || p_dia::text));
  select coalesce(sum(fotos), 0) into v_total from public.fotos_uso where dia = p_dia;
  if v_total >= p_tope_total then
    return -2;
  end if;
  insert into public.fotos_uso as u (user_id, dia, fotos) values (p_user, p_dia, 1)
    on conflict (user_id, dia) do update set fotos = u.fotos + 1 where u.fotos < p_tope
    returning u.fotos into v_usadas;
  return coalesce(v_usadas, -1);
end;
$$;

-- Devuelve una foto que no se pudo leer (falló el modelo o la conexión): no cuenta para el cupo.
create or replace function public.fotos_devolver(p_user uuid, p_dia date)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.fotos_uso set fotos = greatest(fotos - 1, 0) where user_id = p_user and dia = p_dia;
$$;

revoke all on function public.fotos_usar(uuid, date, integer, integer) from public, anon, authenticated;
revoke all on function public.fotos_devolver(uuid, date) from public, anon, authenticated;
grant execute on function public.fotos_usar(uuid, date, integer, integer) to service_role;
grant execute on function public.fotos_devolver(uuid, date) to service_role;
