-- Topes por cuenta: cuánto pesa cada fila y cuántas filas tiene cada persona. Están muy por encima de lo que se usa.

-- Lo que pesa cada fila. "not valid": no revisa lo que ya está guardado, así que no puede fallar al aplicarse.
alter table public.cartera_activos drop constraint if exists tope_de_tamano;
alter table public.cartera_activos add constraint tope_de_tamano check (length(id) <= 300 and octet_length(datos::text) <= 4000) not valid;
alter table public.cartera_movimientos drop constraint if exists tope_de_tamano;
alter table public.cartera_movimientos add constraint tope_de_tamano check (length(id) <= 300 and length(activo_id) <= 300 and octet_length(datos::text) <= 4000) not valid;
alter table public.cartera_ajustes drop constraint if exists tope_de_tamano;
alter table public.cartera_ajustes add constraint tope_de_tamano check (octet_length(datos::text) <= 20000) not valid;
alter table public.alertas drop constraint if exists tope_de_tamano;
alter table public.alertas add constraint tope_de_tamano check (length(id) <= 300 and octet_length(datos::text) <= 4000) not valid;

-- Cuántas filas tiene cada persona. Se cuenta una vez por pedido y persona, nunca por fila: en una sola consulta, Postgres
-- repetía la cuenta por cada fila nueva, e importar 20.000 movimientos tardaba minutos (28/12/2026).
create or replace function public.tope_de_filas() returns trigger language plpgsql set search_path = '' as $$
declare
  tope integer := tg_argv[0]::integer;
  persona uuid;
  cuantas integer;
begin
  for persona in select distinct user_id from nuevas loop
    execute format('select count(*) from (select 1 from public.%I where user_id = $1 limit $2) x', tg_table_name) into cuantas using persona, tope + 1;
    if cuantas > tope then
      raise exception 'Llegaste al máximo de % filas', tope using errcode = 'check_violation';
    end if;
  end loop;
  return null;
end;
$$;
revoke all on function public.tope_de_filas() from public, anon, authenticated;

create or replace trigger tope_de_filas after insert on public.cartera_activos
  referencing new table as nuevas for each statement execute function public.tope_de_filas(2000);
create or replace trigger tope_de_filas after insert on public.cartera_movimientos
  referencing new table as nuevas for each statement execute function public.tope_de_filas(20000);
create or replace trigger tope_de_filas after insert on public.alertas
  referencing new table as nuevas for each statement execute function public.tope_de_filas(100);
