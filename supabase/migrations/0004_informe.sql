-- Informe semanal de Rinde Pro: sale los domingos a las 10 (hora argentina), por mail y con un PDF adjunto.
-- Todo se escribe desde el servidor con la clave secreta. Los usuarios solo pueden leer y cambiar qué mails reciben.

-- Noticias guardadas durante la semana. Los feeds RSS de los medios traen solo los últimos uno a tres días:
-- para resumir la semana entera, el servidor las guarda cada dos horas.
create table if not exists public.noticias_guardadas (
  url text primary key,
  medio_id text not null,
  titulo text not null,
  resumen text not null default '',
  fecha timestamptz not null,
  guardada timestamptz not null default now()
);
create index if not exists noticias_guardadas_fecha on public.noticias_guardadas (fecha);
alter table public.noticias_guardadas enable row level security;
revoke all on public.noticias_guardadas from anon, authenticated;

-- El informe de cada semana (números y textos), el mismo para todos. `semana` es el domingo en que sale.
create table if not exists public.informes (
  semana date primary key,
  contenido jsonb not null,
  creado timestamptz not null default now()
);
alter table public.informes enable row level security;
revoke all on public.informes from anon, authenticated;

-- Un envío por usuario y por semana: así un reintento nunca manda el mismo informe dos veces.
create table if not exists public.informe_envios (
  semana date not null references public.informes (semana) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  estado text not null default 'enviando' check (estado in ('enviando', 'enviado', 'error')),
  mail_id text,
  error text,
  actualizado timestamptz not null default now(),
  primary key (semana, user_id)
);
alter table public.informe_envios enable row level security;
revoke all on public.informe_envios from anon, authenticated;

-- Qué mails quiere recibir cada usuario. Sin fila, recibe todos. El token va en el link "Dejar de recibirlo".
create table if not exists public.avisos_mail (
  user_id uuid primary key references auth.users (id) on delete cascade,
  informe boolean not null default true,
  alertas boolean not null default true,
  token uuid not null default gen_random_uuid() unique,
  actualizado timestamptz not null default now()
);
alter table public.avisos_mail enable row level security;
revoke all on public.avisos_mail from anon, authenticated;
grant select (user_id, informe, alertas) on public.avisos_mail to authenticated;
grant update (informe, alertas) on public.avisos_mail to authenticated;

drop policy if exists "cada uno lo suyo" on public.avisos_mail;
create policy "cada uno lo suyo" on public.avisos_mail for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "cada uno cambia lo suyo" on public.avisos_mail;
create policy "cada uno cambia lo suyo" on public.avisos_mail for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
