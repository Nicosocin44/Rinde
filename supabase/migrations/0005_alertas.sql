-- Alertas en la cuenta del usuario, para avisar por mail a los usuarios Pro (aunque no tengan Rinde abierto).
-- Sin sesión, las alertas siguen en el navegador, como antes.

-- Las alertas de cada usuario. Cada fila guarda el objeto tal cual lo arma el sitio (src/lib/alertas/evaluar.ts).
-- `activa` repite datos->activa para que el servidor filtre sin leer el objeto.
create table if not exists public.alertas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  datos jsonb not null,
  activa boolean not null default true,
  creada timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists alertas_activas on public.alertas (activa) where activa;

alter table public.alertas enable row level security;
revoke all on public.alertas from anon;
grant select, insert, update, delete on public.alertas to authenticated;

drop policy if exists "cada uno lo suyo" on public.alertas;
create policy "cada uno lo suyo" on public.alertas for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Qué pasó con cada alerta en la última revisión y cuándo se mandó el último mail. Solo la escribe el servidor.
-- `firma` es la alerta sin la hora del último aviso en el sitio: si cambia (otro valor, otro dólar), empieza de cero.
create table if not exists public.alertas_envios (
  user_id uuid not null,
  alerta_id text not null,
  firma text not null,
  cumplida boolean,
  clave text,
  avisada timestamptz,
  revisada timestamptz not null default now(),
  primary key (user_id, alerta_id),
  foreign key (user_id, alerta_id) references public.alertas (user_id, id) on delete cascade
);
alter table public.alertas_envios enable row level security;
revoke all on public.alertas_envios from anon, authenticated;

-- Que cada usuario pueda crear su fila de preferencias de mail desde el sitio (el interruptor "Avisarme por mail").
grant insert (user_id, informe, alertas) on public.avisos_mail to authenticated;
drop policy if exists "cada uno crea lo suyo" on public.avisos_mail;
create policy "cada uno crea lo suyo" on public.avisos_mail for insert to authenticated
  with check ((select auth.uid()) = user_id);
