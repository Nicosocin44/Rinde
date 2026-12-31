import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { como, crearBase } from "./entorno/supabase-falso.mjs";

/**
 * La seguridad de la base, con las migraciones del repo en un Postgres de verdad: dos personas con cuenta y una sin.
 * Lo que decide quién ve qué son las políticas de la base, no la web; por eso se prueban acá.
 */
type Fila = Record<string, unknown>;
type Quien = { rol: "anon" | "authenticated" | "service_role"; datos?: { sub: string } };
let db: PGlite;
const ANA = "11111111-1111-4111-8111-111111111111";
const BETO = "22222222-2222-4222-8222-222222222222";
const ana: Quien = { rol: "authenticated", datos: { sub: ANA } };
const beto: Quien = { rol: "authenticated", datos: { sub: BETO } };
const nadie: Quien = { rol: "anon" };
const servidor: Quien = { rol: "service_role" };
const correr = (quien: Quien, sql: string): Promise<Fila[]> => como(db, quien, async (tx) => (await tx.query<Fila>(sql)).rows);

beforeAll(async () => {
  db = await crearBase();
  await db.exec(`insert into auth.users (id, email) values ('${ANA}', 'ana@prueba.test'), ('${BETO}', 'beto@prueba.test')`);
  await correr(ana, `insert into public.cartera_activos (id, datos) values ('a1', '{"nombre":"AAPL"}')`);
  await correr(ana, `insert into public.cartera_movimientos (id, activo_id, datos) values ('m1', 'a1', '{"cantidad":"10"}')`);
  await correr(ana, `insert into public.alertas (id, datos, activa) values ('al1', '{"tipo":"dolar"}', true)`);
  await correr(servidor, `insert into public.suscripciones (user_id, origen, estado, vence) values ('${ANA}', 'codigo', 'activa', now() + interval '30 days')`);
}, 30_000);
afterAll(() => db.close());

describe("cada tabla de la base", () => {
  it("tiene la seguridad por fila encendida", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`);
    expect(rows.length).toBeGreaterThanOrEqual(15);
    expect(rows.filter((t) => !t.relrowsecurity).map((t) => t.relname)).toEqual([]);
  });

  it("sin sesión no se lee ni una fila de una persona", async () => {
    const { rows } = await db.query<{ tabla: string }>(`select distinct table_name as tabla from information_schema.columns where table_schema = 'public' and column_name = 'user_id'`);
    for (const { tabla } of rows) expect(await correr(nadie, `select * from public.${tabla}`).catch(() => []), tabla).toEqual([]);
  });

  it("con sesión, nadie ve filas de otra persona en ninguna tabla", async () => {
    const { rows } = await db.query<{ tabla: string }>(`select distinct table_name as tabla from information_schema.columns where table_schema = 'public' and column_name = 'user_id'`);
    for (const { tabla } of rows) expect(await correr(beto, `select * from public.${tabla} where user_id = '${ANA}'`).catch(() => []), tabla).toEqual([]);
    expect(await correr(ana, "select id from public.cartera_activos")).toEqual([{ id: "a1" }]);
  });
});

describe("cambiando el id a mano, Beto no puede", () => {
  it("editar ni borrar lo de Ana", async () => {
    await correr(beto, `update public.cartera_activos set datos = '{}' where user_id = '${ANA}'`);
    await correr(beto, `delete from public.cartera_activos where user_id = '${ANA}'`);
    await correr(beto, `delete from public.alertas where user_id = '${ANA}'`);
    expect(await correr(ana, "select datos->>'nombre' as nombre from public.cartera_activos")).toEqual([{ nombre: "AAPL" }]);
    expect(await correr(ana, "select id from public.alertas")).toEqual([{ id: "al1" }]);
  });
  it("cargar algo a nombre de Ana", async () => {
    await expect(correr(beto, `insert into public.cartera_activos (user_id, id, datos) values ('${ANA}', 'x', '{}')`)).rejects.toThrow(/row-level security/);
    await expect(correr(beto, `insert into public.alertas (user_id, id, datos, activa) values ('${ANA}', 'x', '{}', true)`)).rejects.toThrow(/row-level security/);
  });
  it("pasarle a Ana una fila suya", async () => {
    await correr(beto, `insert into public.cartera_activos (id, datos) values ('b1', '{}')`);
    await expect(correr(beto, `update public.cartera_activos set user_id = '${ANA}' where id = 'b1'`)).rejects.toThrow();
  });
});

describe("nadie se regala Rinde Pro ni preguntas", () => {
  it("no puede crear ni estirar su suscripción", async () => {
    await expect(correr(beto, `insert into public.suscripciones (user_id, origen, estado, vence) values ('${BETO}', 'codigo', 'activa', null)`)).rejects.toThrow();
    await correr(ana, `update public.suscripciones set vence = now() + interval '10 years' where user_id = '${ANA}'`).catch(() => []);
    expect(await correr(ana, "select vence < now() + interval '31 days' as igual from public.suscripciones")).toEqual([{ igual: true }]);
  });
  it("no puede leer los códigos promocionales ni tocar los cupos", async () => {
    expect(await correr(beto, "select * from public.codigos_pro").catch(() => [])).toEqual([]);
    for (const f of [`rindecito_usar('${BETO}', '2026-12-27', 999, 99999)`, `rindecito_devolver('${BETO}', '2026-12-27')`, `fotos_devolver('${BETO}', '2026-12-27')`])
      await expect(correr(beto, `select public.${f}`), f).rejects.toThrow(/permission denied|does not exist/);
  });
});

describe("cupo de Rindecito", () => {
  const usar = async (quien: string, dia: string, tope = 3, total = 5) => (await correr(servidor, `select public.rindecito_usar('${quien}', '${dia}', ${tope}, ${total}) as n`))[0]!.n;
  it("corta en el tope de la persona y no sigue sumando", async () => {
    expect([await usar(ANA, "2026-01-01"), await usar(ANA, "2026-01-01"), await usar(ANA, "2026-01-01"), await usar(ANA, "2026-01-01"), await usar(ANA, "2026-01-01")]).toEqual([1, 2, 3, -1, -1]);
    expect(await usar(ANA, "2026-01-02")).toBe(1);
  });
  it("corta en el tope del sitio entero", async () => {
    for (let i = 0; i < 3; i++) await usar(ANA, "2026-01-03");
    expect([await usar(BETO, "2026-01-03"), await usar(BETO, "2026-01-03"), await usar(BETO, "2026-01-03")]).toEqual([1, 2, -2]);
  });
  it("una pregunta que falló se devuelve, y nunca queda en negativo", async () => {
    await usar(BETO, "2026-01-04");
    for (let i = 0; i < 3; i++) await correr(servidor, `select public.rindecito_devolver('${BETO}', '2026-01-04')`);
    expect(await usar(BETO, "2026-01-04")).toBe(1);
  });
});

describe("topes por cuenta", () => {
  const muchas = (tabla: string, n: number, extra = "") => `insert into public.${tabla} (id, datos${extra && ", activo_id"}) select 'lote' || i, '{}'${extra} from generate_series(1, ${n}) i on conflict do nothing`;
  it("no entra una fila gigante", async () => {
    for (const t of ["cartera_activos (id, datos) values ('g', ", "cartera_movimientos (id, activo_id, datos) values ('g', 'a', ", "alertas (id, datos) values ('g', ", "cartera_ajustes (datos) values ("])
      await expect(correr(beto, `insert into public.${t}jsonb_build_object('x', repeat('x', 25000)))`), t).rejects.toThrow(/tope_de_tamano/);
  });
  it("ni más filas que el tope, de una vez o de a poco", async () => {
    await expect(correr(beto, muchas("alertas", 101))).rejects.toThrow(/Llegaste al máximo de 100 filas/);
    await correr(beto, muchas("alertas", 100));
    await expect(correr(beto, "insert into public.alertas (id, datos) values ('una-mas', '{}')")).rejects.toThrow(/Llegaste al máximo/);
    // Cambiar una que ya tiene, sí. Y el tope es de cada uno: a Ana no la frena lo de Beto.
    await correr(beto, "insert into public.alertas (id, datos) values ('lote1', '{\"v\":2}') on conflict (user_id, id) do update set datos = excluded.datos");
    await correr(ana, "insert into public.alertas (id, datos) values ('al2', '{}')");
    await expect(correr(beto, muchas("cartera_activos", 2001))).rejects.toThrow(/2000 filas/);
    await expect(correr(beto, muchas("cartera_movimientos", 20001, ", 'a'"))).rejects.toThrow(/20000 filas/);
  });
  it("y una cartera enorme de verdad entra", async () => {
    await correr(beto, muchas("cartera_movimientos", 10_000, ", 'a'"));
    await correr(beto, "delete from public.cartera_movimientos");
    await correr(beto, "delete from public.alertas");
  });
});

describe("borrar la cuenta", () => {
  it("se lleva todo lo de esa persona y nada de las demás", async () => {
    await expect(correr(nadie, "select public.borrar_mi_cuenta()")).rejects.toThrow();
    await correr(ana, "select public.borrar_mi_cuenta()");
    const { rows } = await db.query<{ tabla: string }>(`select distinct table_name as tabla from information_schema.columns where table_schema = 'public' and column_name = 'user_id'`);
    for (const { tabla } of rows) expect((await db.query(`select 1 from public.${tabla} where user_id = '${ANA}'`)).rows, tabla).toEqual([]);
    expect((await db.query("select email from auth.users")).rows).toEqual([{ email: "beto@prueba.test" }]);
    expect(await correr(beto, "select id from public.cartera_activos")).toEqual([{ id: "b1" }]);
  });
});
