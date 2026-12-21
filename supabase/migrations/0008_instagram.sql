-- La conexión de Rinde con su cuenta de Instagram (@donde.rinde) para publicar por la API. Una sola fila.
-- El token sale del permiso que da la cuenta (Business Login for Instagram) y dura 60 días: una tarea programada lo
-- renueva antes (vercel.json → instagram-renovar). ig_user_id es el id de la cuenta profesional, el que pide /media.
-- Solo la lee y la escribe el servidor (con la clave secreta).
create table if not exists public.instagram_conexion (
  id smallint primary key default 1 check (id = 1),
  ig_user_id text not null,
  usuario text not null,
  access_token text not null,
  vence timestamptz not null,
  conectada timestamptz not null default now(),
  actualizada timestamptz not null default now()
);

alter table public.instagram_conexion enable row level security;
revoke all on public.instagram_conexion from anon, authenticated;
