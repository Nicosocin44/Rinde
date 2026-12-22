-- Avisos de la cartera por mail (Rinde Pro): vencimientos, plata quieta y cobros sin reinvertir.

-- El interruptor de este mail, al lado de los otros dos. Sin fila, los recibe.
alter table public.avisos_mail add column if not exists cartera boolean not null default true;
grant select (cartera), insert (cartera), update (cartera) on public.avisos_mail to authenticated;

-- Qué aviso se mandó a quién y cuándo, para no repetirlo. Solo la escribe el servidor. No guarda montos ni el texto:
-- solo qué aviso fue (`liquidez-billetera:x`, `vencimiento-plazo_fijo:1`).
create table if not exists public.cartera_avisos (
  user_id uuid not null references auth.users (id) on delete cascade,
  aviso text not null,
  enviado timestamptz not null default now(),
  primary key (user_id, aviso)
);
alter table public.cartera_avisos enable row level security;
revoke all on public.cartera_avisos from anon, authenticated;
