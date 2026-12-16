-- Rinde Pro: quién tiene Pro y hasta cuándo, y los códigos promocionales que regalamos.
-- Cada usuario lee solo su fila de `suscripciones`; nadie la escribe desde el navegador. La escriben el servidor
-- (con la clave secreta, al volver de Mercado Pago o cuando avisa su webhook) y la función `canjear_codigo`.

create table if not exists public.suscripciones (
  user_id uuid primary key references auth.users (id) on delete cascade,
  origen text not null check (origen in ('mercadopago', 'codigo')),
  estado text not null check (estado in ('pendiente', 'activa', 'pausada', 'cancelada')),
  -- Hasta cuándo tiene Pro. Vacío solo con un código sin vencimiento.
  vence timestamptz,
  mp_preapproval_id text unique,
  codigo text,
  actualizado timestamptz not null default now()
);

alter table public.suscripciones enable row level security;
revoke all on public.suscripciones from anon, authenticated;
grant select on public.suscripciones to authenticated;

drop policy if exists "cada uno la suya" on public.suscripciones;
create policy "cada uno la suya" on public.suscripciones for select to authenticated
  using ((select auth.uid()) = user_id);

-- Códigos promocionales. Los crea `pnpm pro:codigo`; los usuarios no los pueden listar.
create table if not exists public.codigos_promo (
  codigo text primary key,
  -- Días de Pro que regala. Vacío: Pro sin vencimiento.
  dias integer check (dias is null or dias > 0),
  usos_max integer not null default 1 check (usos_max > 0),
  usos integer not null default 0,
  nota text,
  activo boolean not null default true,
  creado timestamptz not null default now()
);

alter table public.codigos_promo enable row level security;
revoke all on public.codigos_promo from anon, authenticated;

-- Quién canjeó cada código (un mismo código no se canjea dos veces en la misma cuenta).
create table if not exists public.canjes (
  codigo text not null references public.codigos_promo (codigo) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  canjeado timestamptz not null default now(),
  primary key (codigo, user_id)
);

alter table public.canjes enable row level security;
revoke all on public.canjes from anon, authenticated;

-- Canjear un código con la sesión del usuario. Errores con nombre (los traduce la web):
-- codigo_invalido, codigo_agotado, codigo_ya_usado, ya_tenes_pro.
create or replace function public.canjear_codigo(p_codigo text)
returns table (hasta timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_codigo public.codigos_promo%rowtype;
  v_actual public.suscripciones%rowtype;
  v_vence timestamptz;
begin
  if v_uid is null then
    raise exception 'sin_sesion' using errcode = '42501';
  end if;

  select * into v_codigo from public.codigos_promo
    where codigo = upper(trim(p_codigo)) and activo
    for update;
  if not found then
    raise exception 'codigo_invalido' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.canjes c where c.codigo = v_codigo.codigo and c.user_id = v_uid) then
    raise exception 'codigo_ya_usado' using errcode = 'P0001';
  end if;
  if v_codigo.usos >= v_codigo.usos_max then
    raise exception 'codigo_agotado' using errcode = 'P0001';
  end if;

  select * into v_actual from public.suscripciones s where s.user_id = v_uid for update;
  -- Pro para siempre: no hay nada que sumar. Y un pago activo en Mercado Pago no se pisa con un código.
  if found and v_actual.estado <> 'pendiente' and v_actual.vence is null then
    raise exception 'ya_tenes_pro' using errcode = 'P0001';
  end if;
  if found and v_actual.origen = 'mercadopago' and v_actual.estado = 'activa' and v_actual.vence > now() then
    raise exception 'ya_tenes_pro' using errcode = 'P0001';
  end if;

  if v_codigo.dias is null then
    v_vence := null;
  elsif found and v_actual.estado <> 'pendiente' and v_actual.vence > now() then
    -- Si todavía le quedan días (otro código, o un pago cancelado), se suman.
    v_vence := v_actual.vence + make_interval(days => v_codigo.dias);
  else
    v_vence := now() + make_interval(days => v_codigo.dias);
  end if;

  insert into public.suscripciones (user_id, origen, estado, vence, mp_preapproval_id, codigo, actualizado)
    values (v_uid, 'codigo', 'activa', v_vence, null, v_codigo.codigo, now())
    on conflict (user_id) do update
      set origen = 'codigo', estado = 'activa', vence = v_vence, mp_preapproval_id = null,
          codigo = v_codigo.codigo, actualizado = now();

  update public.codigos_promo set usos = usos + 1 where codigo = v_codigo.codigo;
  insert into public.canjes (codigo, user_id) values (v_codigo.codigo, v_uid);

  return query select v_vence;
end;
$$;

revoke all on function public.canjear_codigo(text) from public, anon;
grant execute on function public.canjear_codigo(text) to authenticated;
