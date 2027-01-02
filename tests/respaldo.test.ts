import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { copiar, restaurar, type Copia } from "../scripts/respaldo.mjs";
import { como, crearBase } from "./entorno/supabase-falso.mjs";

/** La copia de la base, de punta a punta en dos Postgres de verdad: se copia una, se carga en otra vacía y se comparan. */
type Fila = Record<string, unknown>;
const ANA = "11111111-1111-4111-8111-111111111111";
const BETO = "22222222-2222-4222-8222-222222222222";
let vieja: PGlite;
let nueva: PGlite;
let copia: Copia;

const correr = <T,>(db: PGlite, f: (q: (sql: string, v?: unknown[]) => Promise<Fila[]>) => Promise<T>) => db.transaction((tx) => f(async (sql, v) => (await tx.query<Fila>(sql, v)).rows));
const deAna = (db: PGlite, sql: string) => como(db, { rol: "authenticated", datos: { sub: ANA } }, async (tx) => (await tx.query<Fila>(sql)).rows);

beforeAll(async () => {
  [vieja, nueva] = await Promise.all([crearBase(), crearBase()]);
  await vieja.exec(`insert into auth.users (id, email) values ('${ANA}', 'ana@prueba.test'), ('${BETO}', 'beto@prueba.test')`);
  await deAna(vieja, `insert into public.cartera_activos (id, datos) values ('a1', '{"nombre":"Ñandú \\"S.A.\\"","nota":"línea 1\\nlínea 2"}')`);
  await deAna(vieja, `insert into public.cartera_movimientos (id, activo_id, datos) select 'm' || n, 'a1', jsonb_build_object('cantidad', 0.1234567890123456789 + n) from generate_series(1, 1200) n`);
  await deAna(vieja, `insert into public.alertas (id, datos, activa) values ('al1', '{"tipo":"dolar"}', true)`);
  await vieja.exec(`insert into public.suscripciones (user_id, origen, estado, vence) values ('${ANA}', 'codigo', 'activa', '2027-02-01T03:00:00.123456Z')`);
  copia = JSON.parse(JSON.stringify(await correr(vieja, copiar))) as Copia;
}, 40_000);
afterAll(() => Promise.all([vieja.close(), nueva.close()]));

describe("copia de la base", () => {
  it("se restaura en una base vacía y queda idéntica, tabla por tabla", async () => {
    const cuentas = await correr(nueva, (q) => restaurar(q, copia));
    expect(cuentas).toMatchObject({ "auth.users": 2, "public.cartera_movimientos": 1200, "public.suscripciones": 1 });
    const otra = await correr(nueva, copiar);
    const ordenada = (c: Copia) => c.tablas.map((t) => ({ tabla: `${t.esquema}.${t.tabla}`, filas: [...t.filas].sort() }));
    expect(ordenada(otra)).toEqual(ordenada(copia));
    // Los números largos no se redondean.
    expect((await deAna(nueva, "select datos->>'cantidad' as c from public.cartera_movimientos where id = 'm7'"))[0]!.c).toBe("7.1234567890123456789");
  });

  it("después de restaurar, cada uno ve solo lo suyo y puede seguir cargando", async () => {
    expect(await deAna(nueva, "select id from public.cartera_activos")).toHaveLength(1);
    expect(await como(nueva, { rol: "authenticated", datos: { sub: BETO } }, async (tx) => (await tx.query("select id from public.cartera_activos")).rows)).toHaveLength(0);
    await deAna(nueva, `insert into public.cartera_movimientos (id, activo_id, datos) values ('nuevo', 'a1', '{"cantidad":"1"}')`);
  });

  it("nunca pisa una base que ya tiene datos", async () => {
    await expect(correr(vieja, (q) => restaurar(q, copia))).rejects.toThrow("no está vacía");
    expect((await vieja.query<{ n: number }>("select count(*)::int as n from public.cartera_movimientos")).rows[0]!.n).toBe(1200);
  });

  it("no se lleva las llaves de las redes", () => {
    expect(copia.tablas.map((t) => t.tabla)).not.toEqual(expect.arrayContaining(["x_conexion"]));
    expect(copia.tablas.map((t) => t.tabla)).not.toEqual(expect.arrayContaining(["instagram_conexion"]));
  });
});
