-- Rindecito, el asistente de IA de Rinde Pro: cuántas preguntas hizo cada usuario cada día (hora de Argentina).
-- Solo la lee y la escribe el servidor (con la clave secreta), para que nadie se suba el cupo desde el navegador.
create table if not exists public.rindecito_uso (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null,
  preguntas integer not null default 0 check (preguntas >= 0),
  primary key (user_id, dia)
);
create index if not exists rindecito_uso_dia on public.rindecito_uso (dia);

alter table public.rindecito_uso enable row level security;
revoke all on public.rindecito_uso from anon, authenticated;

-- Anota una pregunta si quedan en el cupo del usuario y en el tope total del día (el freno de gasto de todo el sitio).
-- Devuelve cuántas lleva el usuario ese día con esta, -1 si ya usó su cupo o -2 si se llegó al tope total.
-- El candado por día hace que dos preguntas al mismo tiempo no pasen juntas el tope total.
create or replace function public.rindecito_usar(p_user uuid, p_dia date, p_tope integer, p_tope_total integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_usadas integer;
begin
  perform pg_advisory_xact_lock(hashtext('rindecito:' || p_dia::text));
  select coalesce(sum(preguntas), 0) into v_total from public.rindecito_uso where dia = p_dia;
  if v_total >= p_tope_total then
    return -2;
  end if;
  insert into public.rindecito_uso as u (user_id, dia, preguntas) values (p_user, p_dia, 1)
    on conflict (user_id, dia) do update set preguntas = u.preguntas + 1 where u.preguntas < p_tope
    returning u.preguntas into v_usadas;
  return coalesce(v_usadas, -1);
end;
$$;

-- Devuelve una pregunta que no se pudo contestar (falló el modelo o la conexión): no cuenta para el cupo.
create or replace function public.rindecito_devolver(p_user uuid, p_dia date)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.rindecito_uso set preguntas = greatest(preguntas - 1, 0) where user_id = p_user and dia = p_dia;
$$;

revoke all on function public.rindecito_usar(uuid, date, integer, integer) from public, anon, authenticated;
revoke all on function public.rindecito_devolver(uuid, date) from public, anon, authenticated;
grant execute on function public.rindecito_usar(uuid, date, integer, integer) to service_role;
grant execute on function public.rindecito_devolver(uuid, date) to service_role;
