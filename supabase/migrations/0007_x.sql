-- La conexión de Rinde con su cuenta de X (@donderinde) para publicar por la API. Una sola fila.
-- Los tokens salen del permiso que da la cuenta en X (OAuth 2.0). El access token dura unas 2 horas; el refresh token
-- lo renueva y X lo cambia en cada uso, por eso se guarda acá y no en una variable de entorno.
-- Solo la lee y la escribe el servidor (con la clave secreta). Renovar el token pide además X_CLIENT_SECRET, que vive en Vercel.
create table if not exists public.x_conexion (
  id smallint primary key default 1 check (id = 1),
  usuario text,
  access_token text not null,
  refresh_token text not null,
  vence timestamptz not null,
  conectada timestamptz not null default now(),
  actualizada timestamptz not null default now()
);

alter table public.x_conexion enable row level security;
revoke all on public.x_conexion from anon, authenticated;
