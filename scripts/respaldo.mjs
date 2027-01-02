// Copia de la base (las cuentas y todo lo que guardó cada persona) a un archivo en esta compu, y cómo volver a cargarla.
//
//   pnpm db:respaldar                                   guarda rinde-AAAA-MM-DD-HHMM.json.gz en la carpeta "Respaldos Rinde" del usuario
//   DESTINO=postgres://… node scripts/respaldo.mjs restaurar <archivo>
//
// Para copiar usa POSTGRES_URL_NON_POOLING de .env.local y solo lee. Para restaurar hay que escribir la base de destino
// a mano en DESTINO, con las migraciones ya aplicadas (pnpm db:migrar) y vacía: si tiene una sola fila, no toca nada.
//
// EL ARCHIVO TIENE DATOS PERSONALES (mails y carteras). Nunca va al repositorio, que es público, ni a un chat.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";

/** Las llaves de X e Instagram no se copian: se vuelven a conectar. `_migraciones` la escribe cada base. */
const AFUERA = new Set(["public._migraciones", "public.x_conexion", "public.instagram_conexion"]);
const ident = (s) => `"${s.replace(/"/g, '""')}"`;
const nombreDe = (t) => `${ident(t.esquema)}.${ident(t.tabla)}`;
const LOTE = 500;

/** Las tablas a copiar, con sus columnas (sin las que calcula la base sola). `consulta(sql, valores)` devuelve filas. */
async function tablasDe(consulta) {
  const filas = await consulta(`
    select c.table_schema as esquema, c.table_name as tabla, array_to_json(array_agg(c.column_name order by c.ordinal_position))::text as columnas
    from information_schema.columns c join information_schema.tables t using (table_schema, table_name)
    where t.table_type = 'BASE TABLE' and c.is_generated = 'NEVER'
      and (c.table_schema = 'public' or (c.table_schema = 'auth' and c.table_name in ('users', 'identities')))
    group by 1, 2 order by 1, 2`);
  return filas.map((t) => ({ ...t, columnas: JSON.parse(t.columnas) })).filter((t) => !AFUERA.has(`${t.esquema}.${t.tabla}`));
}

/** Cada fila va como texto, tal como la escribe Postgres: pasarla por JavaScript redondearía los números largos. */
export async function copiar(consulta) {
  const tablas = [];
  for (const t of await tablasDe(consulta)) {
    const filas = await consulta(`select to_jsonb(x)::text as fila from (select ${t.columnas.map(ident).join(", ")} from ${nombreDe(t)}) x`);
    tablas.push({ ...t, filas: filas.map((f) => f.fila) });
  }
  return { version: 1, creada: new Date().toISOString(), tablas };
}

/** Carga una copia en una base vacía. Va toda junta, adentro de una transacción: si algo falla, no queda nada a medias. */
export async function restaurar(consulta, copia) {
  if (copia.version !== 1) throw new Error("No reconozco esta copia.");
  const destino = new Map((await tablasDe(consulta)).map((t) => [`${t.esquema}.${t.tabla}`, t]));
  for (const t of destino.values()) {
    const [{ hay }] = await consulta(`select exists (select 1 from ${nombreDe(t)}) as hay`);
    if (hay) throw new Error(`La base de destino no está vacía (${t.esquema}.${t.tabla}). No se tocó nada.`);
  }
  for (const t of copia.tablas) if (t.filas.length && !destino.has(`${t.esquema}.${t.tabla}`)) throw new Error(`A la base de destino le falta la tabla ${t.esquema}.${t.tabla}: aplicá antes las migraciones.`);
  // Sin disparadores ni orden entre tablas: lo que se carga ya era correcto.
  await consulta("set local session_replication_role = replica");
  const cuentas = {};
  for (const t of copia.tablas) {
    if (!t.filas.length) continue;
    const columnas = t.columnas.filter((c) => destino.get(`${t.esquema}.${t.tabla}`).columnas.includes(c)).map(ident).join(", ");
    for (let i = 0; i < t.filas.length; i += LOTE)
      await consulta(`insert into ${nombreDe(t)} (${columnas}) overriding system value select ${columnas} from jsonb_populate_recordset(null::${nombreDe(t)}, $1::text::jsonb)`, [`[${t.filas.slice(i, i + LOTE).join(",")}]`]);
    cuentas[`${t.esquema}.${t.tabla}`] = t.filas.length;
  }
  return cuentas;
}

async function conBase(url, modo, f) {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url.replace(/[?&]sslmode=[^&]*/, ""), { ssl: "require", max: 1, onnotice: () => {} });
  try {
    return await sql.begin(modo, (tx) => f((texto, valores = []) => tx.unsafe(texto, valores)));
  } finally {
    await sql.end();
  }
}

async function principal([orden, archivo]) {
  if (orden === "guardar") {
    const url = process.env.POSTGRES_URL_NON_POOLING;
    if (!url) throw new Error("Falta POSTGRES_URL_NON_POOLING. Corré `vercel env pull .env.local` y usá `pnpm db:respaldar`.");
    const carpeta = resolve(archivo ?? join(homedir(), "Respaldos Rinde"));
    const desdeElRepo = relative(join(import.meta.dirname, ".."), carpeta);
    if (!desdeElRepo.startsWith("..") && !/^[a-z]:/i.test(desdeElRepo)) throw new Error("Elegí una carpeta fuera del proyecto: el repositorio es público y la copia tiene datos personales.");
    // Una sola foto de la base, aunque alguien guarde algo mientras se copia. Solo lectura.
    const copia = await conBase(url, "isolation level repeatable read read only", copiar);
    mkdirSync(carpeta, { recursive: true });
    const destino = join(carpeta, `rinde-${copia.creada.slice(0, 16).replace("T", "-").replace(":", "")}.json.gz`);
    writeFileSync(destino, gzipSync(JSON.stringify(copia)), { flag: "wx", mode: 0o600 });
    for (const t of copia.tablas) console.log(`${String(t.filas.length).padStart(7)}  ${t.esquema}.${t.tabla}`);
    console.log(`Copia guardada en ${destino}\nTiene mails y carteras de personas: no la subas al repositorio ni la mandes por chat.`);
  } else if (orden === "restaurar" && archivo) {
    if (!process.env.DESTINO) throw new Error("Escribí la base de destino en DESTINO. Tiene que estar vacía y con las migraciones aplicadas.");
    const cuentas = await conBase(process.env.DESTINO, "", (q) => restaurar(q, JSON.parse(gunzipSync(readFileSync(archivo)).toString("utf8"))));
    for (const [t, n] of Object.entries(cuentas)) console.log(`${String(n).padStart(7)}  ${t}`);
    console.log("Copia restaurada.");
  } else throw new Error("Uso: pnpm db:respaldar, o DESTINO=… node scripts/respaldo.mjs restaurar <archivo>");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  principal(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
