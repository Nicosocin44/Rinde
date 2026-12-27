/**
 * La base con muchos usuarios: carga 2.000 personas con cartera y alertas en un Postgres en memoria con nuestras
 * migraciones, y mide cada consulta que hace el sitio como la haría cada persona (con la seguridad por fila puesta).
 *
 *   node tests/carga/base.mjs
 *
 * Avisa si alguna recorre una tabla entera (le falta un índice).
 */
import { como, crearBase } from "../entorno/supabase-falso.mjs";

const PERSONAS = 2000;
const db = await crearBase();
const t0 = Date.now();
await db.exec(`
  insert into auth.users (email) select 'p' || n || '@prueba.test' from generate_series(1, ${PERSONAS}) n;
  insert into public.cartera_activos (user_id, id, datos) select u.id, 'cedear:A' || n, json_build_object('id', 'cedear:A' || n, 'nombre', 'Activo ' || n) from auth.users u, generate_series(1, 12) n;
  insert into public.cartera_movimientos (user_id, id, activo_id, datos) select u.id, gen_random_uuid()::text, 'cedear:A' || (1 + n % 12), json_build_object('fecha', '2026-01-01', 'cantidad', n) from auth.users u, generate_series(1, 60) n;
  insert into public.alertas (user_id, id, activa, datos) select u.id, gen_random_uuid()::text, n < 4, json_build_object('tipo', 'dolar') from auth.users u, generate_series(1, 5) n;
  insert into public.cartera_ajustes (user_id, datos) select id, '{}' from auth.users;
  insert into public.avisos_mail (user_id) select id from auth.users;
  insert into public.suscripciones (user_id, origen, estado, vence) select id, 'codigo', 'activa', now() + interval '30 days' from auth.users;
  insert into public.rindecito_uso (user_id, dia, preguntas) select u.id, current_date - d, 5 from auth.users u, generate_series(0, 29) d;
  analyze;
`);
const n = async (t) => Number((await db.query(`select count(*) as n from public.${t}`)).rows[0].n);
console.log(`Cargado en ${Math.round((Date.now() - t0) / 1000)} s: ${PERSONAS} personas, ${await n("cartera_movimientos")} movimientos, ${await n("alertas")} alertas, ${await n("rindecito_uso")} filas de uso de Rindecito.`);

const bytes = Number((await db.query("select sum(pg_total_relation_size(format('%I.%I', schemaname, tablename)::regclass)) as n from pg_tables where schemaname in ('public', 'auth')")).rows[0].n);
console.log(`Ocupa ${Math.round(bytes / 1048576)} MB: ${(bytes / PERSONAS / 1024).toFixed(1)} KB por persona. En 500 MB entran unas ${Math.floor((500 * 1048576) / (bytes / PERSONAS) / 1000) * 1000} personas con una cartera así.`);

const uno = (await db.query("select id from auth.users offset 777 limit 1")).rows[0].id;
const persona = { rol: "authenticated", datos: { sub: uno } };
const servidor = { rol: "service_role" };
const CONSULTAS = [
  ["Mi cartera: activos", persona, "select datos from public.cartera_activos order by id limit 1000"],
  ["Mi cartera: movimientos", persona, "select datos from public.cartera_movimientos order by id limit 1000"],
  ["Mi cartera: ajustes", persona, "select datos from public.cartera_ajustes"],
  ["Borrar un movimiento: ¿quedan otros?", persona, "select count(*) from public.cartera_movimientos where activo_id = 'cedear:A3'"],
  ["Alertas de la persona", persona, "select datos from public.alertas limit 500"],
  ["¿Tiene Pro?", persona, "select origen, estado, vence from public.suscripciones"],
  ["Mails: preferencias", persona, `select informe from public.avisos_mail where user_id = '${uno}'`],
  ["Rindecito: preguntas de hoy", servidor, `select preguntas from public.rindecito_uso where user_id = '${uno}' and dia = current_date`],
  ["Rindecito: total del sitio hoy", servidor, "select coalesce(sum(preguntas), 0) from public.rindecito_uso where dia = current_date"],
  ["Cada 10 min: alertas activas (página 1)", servidor, "select user_id, id, datos from public.alertas where activa order by user_id, id limit 1000"],
  ["Cada 10 min: alertas activas (página 6)", servidor, "select user_id, id, datos from public.alertas where activa order by user_id, id limit 1000 offset 5000"],
];
const filas = [];
for (const [nombre, quien, sql] of CONSULTAS) {
  const r = await como(db, quien, async (tx) => {
    const tiempos = [];
    for (let i = 0; i < 15; i++) {
      const t = performance.now();
      await tx.query(sql);
      tiempos.push(performance.now() - t);
    }
    const plan = (await tx.query(`explain ${sql}`)).rows.map((x) => x["QUERY PLAN"]).join("\n");
    return { ms: tiempos.sort((a, b) => a - b)[7], plan };
  });
  filas.push({ consulta: nombre, ms: +r.ms.toFixed(1), "recorre toda la tabla": /Seq Scan on (?!users)/.test(r.plan) ? "SÍ" : "no", índice: r.plan.match(/using (\w+)|Index Scan on (\w+)/)?.slice(1).find(Boolean) ?? "-" });
}
console.table(filas);

// Las claves que apuntan a auth.users sin índice propio frenan el borrado de una cuenta.
const sinIndice = (await db.query(`
  select c.conrelid::regclass::text as tabla, a.attname as columna from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])`)).rows;
console.log("Referencias sin índice (hacen lento borrar una cuenta):", sinIndice.length ? sinIndice.map((x) => `${x.tabla}.${x.columna}`).join(", ") : "ninguna");
const t1 = performance.now();
await como(db, persona, (tx) => tx.query("select public.borrar_mi_cuenta()"));
console.log(`Borrar una cuenta entera: ${(performance.now() - t1).toFixed(0)} ms`);
await db.close();
