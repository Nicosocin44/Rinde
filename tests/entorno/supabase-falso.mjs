/**
 * Supabase de prueba: un Postgres de verdad en memoria (PGlite) con NUESTRAS migraciones, detrás de la parte de la API de
 * Supabase que usa Rinde (Auth por código y PostgREST). La seguridad por fila la aplica Postgres, igual que en
 * producción: si una política está mal, acá también se nota. También hace de Mercado Pago, Resend y Anthropic.
 *
 * Solo escucha en 127.0.0.1. Lo que empieza con /__/ es para los tests (leer el código de ingreso, correr SQL).
 */
import { createHash, createHmac, randomInt, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

export const PUERTO_FALSO = 54321;
/** No son claves de nada: las inventa este archivo y solo las entiende este servidor. */
export const CLAVE_PUBLICA_FALSA = "publica-de-prueba";
export const CLAVE_SECRETA_FALSA = "secreta-de-prueba";
export const ID_GOOGLE_FALSO = "google-de-prueba.apps.googleusercontent.com";
const FIRMA_JWT = "firma-de-prueba";

const comillas = (v) => `'${String(v).replace(/'/g, "''")}'`;
const ident = (s) => `"${s.replace(/"/g, '""')}"`;
const b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");

function jwt(datos) {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(datos)}`;
  return `${cuerpo}.${createHmac("sha256", FIRMA_JWT).update(cuerpo).digest("base64url")}`;
}
function leerJwt(token) {
  const [a, b, c] = (token ?? "").split(".");
  if (!c || createHmac("sha256", FIRMA_JWT).update(`${a}.${b}`).digest("base64url") !== c) return null;
  const datos = JSON.parse(Buffer.from(b, "base64url").toString());
  return datos.exp * 1000 > Date.now() ? datos : null;
}

/** La base: los esquemas y roles que trae Supabase, y encima las migraciones del repo tal cual. */
export async function crearBase(carpeta = join(import.meta.dirname, "..", "..", "supabase", "migrations")) {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text unique not null, created_at timestamptz not null default now(), email_confirmed_at timestamptz, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::json->>'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  `);
  for (const f of readdirSync(carpeta).filter((x) => x.endsWith(".sql")).sort()) await db.exec(readFileSync(join(carpeta, f), "utf8"));
  return db;
}

/** Corre algo como lo haría PostgREST: con el rol y los datos de la sesión, y solo mientras dura esa consulta. */
export function como(db, quien, fn) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${quien.rol}; select set_config('request.jwt.claims', ${comillas(JSON.stringify(quien.datos ?? {}))}, true);`);
    return fn(tx);
  });
}

const COLUMNA = (c) => {
  const m = c.match(/^([a-z_]+)(->>?)([a-z_]+)$/i);
  return m ? `${ident(m[1])}${m[2]}${comillas(m[3])}` : ident(c);
};
const OPERADOR = { eq: "=", neq: "<>", lt: "<", lte: "<=", gt: ">", gte: ">=" };
const RESERVADOS = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

/** Parte "a,b(c,d),"e,f"" en sus comas de afuera. */
function separar(texto) {
  const partes = [""];
  let nivel = 0;
  let enComillas = false;
  for (const x of texto) {
    if (x === '"') enComillas = !enComillas;
    if (!enComillas) nivel += x === "(" ? 1 : x === ")" ? -1 : 0;
    if (x === "," && !nivel && !enComillas) partes.push("");
    else partes[partes.length - 1] += x;
  }
  return partes;
}
/** or=(a.is.null,and(b.eq.x,c.lt."fecha")) */
function grupo(union, texto) {
  const partes = separar(texto.slice(1, -1)).map((x) => {
    const anidado = x.match(/^(and|or)(\(.*\))$/s);
    if (anidado) return grupo(anidado[1], anidado[2]);
    const [, c, resto] = x.match(/^([^.]+)\.(.*)$/s);
    return filtros([[c, resto.replace(/^([a-z]+)\."(.*)"$/s, "$1.$2")]]).replace(/^ where /, "");
  });
  return `(${partes.join(` ${union} `)})`;
}

function filtros(p) {
  const partes = [];
  for (const [c, v] of p) {
    if (RESERVADOS.has(c)) continue;
    if (c === "or" || c === "and") {
      partes.push(grupo(c, v));
      continue;
    }
    const [, op, valor] = v.match(/^([a-z]+)\.(.*)$/s) ?? [];
    if (op === "in") partes.push(`${COLUMNA(c)} in (${valor.slice(1, -1).split(",").map((x) => comillas(x.replace(/^"|"$/g, ""))).join(",")})`);
    else if (op === "is") partes.push(`${COLUMNA(c)} is ${valor === "null" ? "null" : valor === "true" ? "true" : "false"}`);
    else if (OPERADOR[op]) partes.push(`${COLUMNA(c)} ${OPERADOR[op]} ${comillas(valor)}`);
    else throw Object.assign(new Error(`filtro sin soporte en el Supabase de prueba: ${c}=${v}`), { code: "PRUEBA" });
  }
  return partes.length ? ` where ${partes.join(" and ")}` : "";
}
const columnas = (p) => ((p.get("select") ?? "*") === "*" ? "*" : p.get("select").split(",").map((c) => COLUMNA(c.trim())).join(", "));

async function rest(db, quien, req, url, cuerpo) {
  const p = url.searchParams;
  const prefiere = req.headers.prefer ?? "";
  const nombre = url.pathname.replace("/rest/v1/", "");
  if (nombre.startsWith("rpc/")) {
    const fn = nombre.slice(4);
    const args = Object.entries(cuerpo ?? {}).map(([k, v]) => `${ident(k)} => ${v === null ? "null" : comillas(typeof v === "object" ? JSON.stringify(v) : v)}`);
    return como(db, quien, async (tx) => {
      const tipo = (await tx.query(`select proretset, prorettype::regtype::text as tipo from pg_proc where pronamespace = 'public'::regnamespace and proname = ${comillas(fn)}`)).rows[0];
      if (!tipo) return { estado: 404, cuerpo: { code: "PGRST202", message: `no existe la función ${fn}` } };
      const { rows } = await tx.query(`select * from public.${ident(fn)}(${args.join(", ")})`);
      if (tipo.tipo === "void") return { estado: 204 };
      return { estado: 200, cuerpo: tipo.proretset ? rows : Object.values(rows[0])[0] };
    });
  }
  const tabla = `public.${ident(nombre)}`;
  const devuelve = prefiere.includes("return=representation");
  const orden = p.get("order")?.split(",").map((o) => `${COLUMNA(o.split(".")[0])} ${o.includes(".desc") ? "desc" : "asc"}`).join(", ");
  const rango = `${p.get("limit") ? ` limit ${Number(p.get("limit"))}` : ""}${p.get("offset") ? ` offset ${Number(p.get("offset"))}` : ""}`;

  return como(db, quien, async (tx) => {
    let filas = [];
    let total = null;
    if (req.method === "GET" || req.method === "HEAD") {
      if (prefiere.includes("count=exact")) total = Number((await tx.query(`select count(*) as n from ${tabla}${filtros(p)}`)).rows[0].n);
      if (req.method === "GET") filas = (await tx.query(`select ${columnas(p)} from ${tabla}${filtros(p)}${orden ? ` order by ${orden}` : ""}${rango}`)).rows;
    } else if (req.method === "DELETE") {
      filas = (await tx.query(`delete from ${tabla}${filtros(p)}${devuelve ? ` returning ${columnas(p)}` : ""}`)).rows;
    } else if (req.method === "PATCH") {
      const cs = Object.keys(cuerpo);
      const set = cs.map((c) => `${ident(c)} = nuevo.${ident(c)}`).join(", ");
      const donde = filtros(p).replace(/^ where /, "");
      // Los filtros van sobre la tabla, no sobre los valores nuevos (que pueden tener las mismas columnas).
      const sql = `update ${tabla} as t set ${set} from (select * from json_populate_record(null::${tabla}, ${comillas(JSON.stringify(cuerpo))}::json)) nuevo${donde ? ` where ${donde.replace(/(^| and | or |\()"/g, '$1t."')}` : ""}`;
      filas = (await tx.query(`${sql}${devuelve ? ` returning ${columnas(p) === "*" ? "t.*" : columnas(p).replace(/"([a-z_]+)"/g, 't."$1"')}` : ""}`)).rows;
    } else if (req.method === "POST") {
      const lista = Array.isArray(cuerpo) ? cuerpo : [cuerpo];
      const cs = [...new Set(lista.flatMap((x) => Object.keys(x)))];
      const cols = cs.map(ident).join(", ");
      let conflicto = "";
      if (prefiere.includes("resolution=")) {
        const clave =
          p.get("on_conflict")?.split(",") ??
          (await tx.query(`select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = ${comillas(tabla)}::regclass and i.indisprimary`)).rows.map((r) => r.attname);
        const accion = prefiere.includes("ignore-duplicates") ? "nothing" : `update set ${cs.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")}`;
        conflicto = ` on conflict (${clave.map(ident).join(", ")}) do ${accion}`;
      }
      filas = (await tx.query(`insert into ${tabla} (${cols}) select ${cols} from json_populate_recordset(null::${tabla}, ${comillas(JSON.stringify(lista))}::json)${conflicto}${devuelve ? ` returning ${columnas(p)}` : ""}`)).rows;
    }
    const encabezados = total === null ? {} : { "content-range": `*/${total}` };
    if (req.method === "HEAD") return { estado: 200, encabezados };
    if (req.method !== "GET" && !devuelve) return { estado: req.method === "POST" ? 201 : 204, encabezados };
    if ((req.headers.accept ?? "").includes("pgrst.object")) {
      if (filas.length !== 1) return { estado: 406, cuerpo: { code: "PGRST116", details: `The result contains ${filas.length} rows`, message: "JSON object requested, multiple (or no) rows returned" } };
      return { estado: 200, cuerpo: filas[0], encabezados };
    }
    return { estado: 200, cuerpo: filas, encabezados };
  });
}

const ESTADO_DE_ERROR = { 42501: 403, 23505: 409, 23503: 409 };

export async function levantarFalso({ puerto = PUERTO_FALSO } = {}) {
  const db = await crearBase();
  const codigos = new Map();
  const refrescos = new Map();
  const conf = { duraSesion: 3600, mailsPorHora: Infinity, demora: 0, base: "bien" };
  const estado = { mailsDeCodigo: [], mails: [], suscripciones: new Map(), pedidosMP: [], ia: [], pedidosIA: [], fallaMP: false };

  const usuarioPublico = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, created_at: u.created_at, email_confirmed_at: u.email_confirmed_at, last_sign_in_at: u.last_sign_in_at, app_metadata: { provider: "email" }, user_metadata: {}, identities: [] });
  const sesion = (u) => {
    const ahora = Math.floor(Date.now() / 1000);
    const refresh_token = randomUUID();
    refrescos.set(refresh_token, u.id);
    const access_token = jwt({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", iat: ahora, exp: ahora + conf.duraSesion, session_id: randomUUID() });
    return { access_token, token_type: "bearer", expires_in: conf.duraSesion, expires_at: ahora + conf.duraSesion, refresh_token, user: usuarioPublico(u) };
  };
  const ingresar = async (email) => sesion((await db.query(`update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()), last_sign_in_at = now() where email = ${comillas(email)} returning *`)).rows[0]);
  const buscar = async (id) => (await db.query(`select * from auth.users where id = ${comillas(id)}`)).rows[0];

  async function auth(req, url, cuerpo, token) {
    const ruta = url.pathname.replace("/auth/v1", "");
    if (ruta === "/otp") {
      const email = String(cuerpo.email ?? "").toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { estado: 400, cuerpo: { code: "validation_failed", message: "Unable to validate email address: invalid format" } };
      if (estado.mailsDeCodigo.length >= conf.mailsPorHora) return { estado: 429, cuerpo: { code: "over_email_send_rate_limit", message: "email rate limit exceeded" } };
      await db.query(`insert into auth.users (email) values (${comillas(email)}) on conflict (email) do nothing`);
      codigos.set(email, { codigo: String(randomInt(10_000_000, 99_999_999)), intentos: 0 });
      estado.mailsDeCodigo.push(email);
      return { estado: 200, cuerpo: {} };
    }
    if (ruta === "/verify") {
      const email = String(cuerpo.email ?? "").toLowerCase();
      const c = codigos.get(email);
      if (!c || c.codigo !== cuerpo.token) return { estado: 403, cuerpo: { code: "otp_expired", message: "Token has expired or is invalid" } };
      codigos.delete(email); // Sirve una sola vez.
      return { estado: 200, cuerpo: await ingresar(email) };
    }
    if (ruta === "/token" && url.searchParams.get("grant_type") === "id_token") {
      // Lo mismo que revisa Supabase: que lo haya firmado Google, que sea para Rinde y que sea de este ingreso.
      const datos = leerJwt(cuerpo.id_token);
      if (!datos || datos.iss !== "https://accounts.google.com") return { estado: 400, cuerpo: { code: "bad_jwt", message: "Bad ID token" } };
      if (datos.aud !== ID_GOOGLE_FALSO) return { estado: 400, cuerpo: { code: "validation_failed", message: "Unacceptable audience in id_token" } };
      if (datos.nonce !== createHash("sha256").update(String(cuerpo.nonce ?? "")).digest("hex")) return { estado: 400, cuerpo: { code: "validation_failed", message: "Nonces mismatch" } };
      await db.query(`insert into auth.users (email) values (${comillas(datos.email)}) on conflict (email) do nothing`);
      return { estado: 200, cuerpo: await ingresar(datos.email) };
    }
    if (ruta === "/token") {
      const id = refrescos.get(cuerpo.refresh_token);
      const u = id && (await buscar(id));
      if (!u) return { estado: 400, cuerpo: { code: "refresh_token_not_found", message: "Invalid Refresh Token: Refresh Token Not Found" } };
      refrescos.delete(cuerpo.refresh_token);
      return { estado: 200, cuerpo: sesion(u) };
    }
    if (ruta === "/user") {
      const datos = leerJwt(token);
      const u = datos && (await buscar(datos.sub));
      return u ? { estado: 200, cuerpo: usuarioPublico(u) } : { estado: 403, cuerpo: { code: datos ? "user_not_found" : "bad_jwt", message: "invalid JWT" } };
    }
    if (ruta === "/logout") {
      const datos = leerJwt(token);
      for (const [r, id] of refrescos) if (id === datos?.sub) refrescos.delete(r);
      return { estado: 204 };
    }
    if (ruta.startsWith("/admin/users")) {
      if (token !== CLAVE_SECRETA_FALSA) return { estado: 401, cuerpo: { code: "not_admin", message: "no autorizado" } };
      const id = ruta.split("/")[3];
      if (!id) return { estado: 200, cuerpo: { users: (await db.query("select * from auth.users")).rows.map(usuarioPublico) } };
      const u = await buscar(id);
      return u ? { estado: 200, cuerpo: usuarioPublico(u) } : { estado: 404, cuerpo: { code: "user_not_found", message: "User not found" } };
    }
    return { estado: 404, cuerpo: { message: `auth sin soporte: ${ruta}` } };
  }

  function mercadoPago(req, ruta, url, cuerpo) {
    estado.pedidosMP.push(`${req.method} ${ruta}`);
    if (estado.fallaMP) return { estado: 503, cuerpo: { message: "Mercado Pago caído (prueba)" } };
    if (ruta === "/preapproval" && req.method === "POST") {
      const s = { id: randomUUID().replace(/-/g, ""), status: "pending", external_reference: cuerpo.external_reference, next_payment_date: null, init_point: "http://127.0.0.1/pago-de-prueba", date_created: new Date().toISOString() };
      estado.suscripciones.set(s.id, s);
      return { estado: 201, cuerpo: s };
    }
    if (ruta === "/preapproval/search") return { estado: 200, cuerpo: { results: [...estado.suscripciones.values()].filter((s) => s.external_reference === url.searchParams.get("external_reference")) } };
    const s = estado.suscripciones.get(ruta.split("/")[2]);
    if (!s) return { estado: 404, cuerpo: { message: "no existe" } };
    if (req.method === "PUT") Object.assign(s, cuerpo, { last_modified: new Date().toISOString() });
    return { estado: 200, cuerpo: s };
  }

  /**
   * Claude de prueba: contesta lo que el test haya puesto en la cola (texto, una herramienta o lo leído en una foto). El
   * chat va en streaming; las fotos, de una. Cada pedido toma lo suyo: así un test de fotos y uno del chat no se cruzan.
   */
  function claude(res, cuerpo) {
    estado.pedidosIA.push(cuerpo);
    // Una pregunta con esta palabra encuentra a Claude saturado, como en una hora pico.
    if (JSON.stringify(cuerpo.messages).includes("SATURADO")) return res.writeHead(429, { "content-type": "application/json", "retry-after": "0" }).end(JSON.stringify({ type: "error", error: { type: "rate_limit_error", message: "prueba" } }));
    const esFoto = (cuerpo.messages ?? []).some((m) => Array.isArray(m.content) && m.content.some((b) => b.type === "image"));
    const i = estado.ia.findIndex((x) => "foto" in x === esFoto);
    const r = i >= 0 ? estado.ia.splice(i, 1)[0] : { texto: "Respuesta de prueba." };
    if (!cuerpo.stream) {
      const texto = esFoto && r.foto ? JSON.stringify(r.foto) : (r.texto ?? "");
      const mensaje = { id: `msg_${randomUUID()}`, type: "message", role: "assistant", model: cuerpo.model, content: [{ type: "text", text: texto }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 10, output_tokens: 20 } };
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(mensaje));
    }
    const mandar = (type, datos) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...datos })}\n\n`);
    res.writeHead(200, { "content-type": "text/event-stream" });
    mandar("message_start", { message: { id: `msg_${randomUUID()}`, type: "message", role: "assistant", model: cuerpo.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
    if (r.herramienta) {
      mandar("content_block_start", { index: 0, content_block: { type: "tool_use", id: `toolu_${randomUUID()}`, name: r.herramienta, input: {} } });
      mandar("content_block_delta", { index: 0, delta: { type: "input_json_delta", partial_json: JSON.stringify(r.entrada) } });
    } else {
      mandar("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
      for (const t of r.texto.match(/.{1,20}/gs) ?? []) mandar("content_block_delta", { index: 0, delta: { type: "text_delta", text: t } });
    }
    mandar("content_block_stop", { index: 0 });
    mandar("message_delta", { delta: { stop_reason: r.herramienta ? "tool_use" : "end_turn", stop_sequence: null }, usage: { output_tokens: 20 } });
    mandar("message_stop", {});
    res.end();
  }

  async function paraTests(ruta, url, cuerpo) {
    if (ruta === "/codigo") return { estado: 200, cuerpo: { codigo: codigos.get(url.searchParams.get("email").toLowerCase())?.codigo ?? null } };
    // El comprobante que daría Google al elegir una cuenta.
    if (ruta === "/google") return { estado: 200, cuerpo: { comprobante: jwt({ iss: "https://accounts.google.com", aud: cuerpo.id, email: cuerpo.email, email_verified: true, nonce: cuerpo.nonce, exp: Math.floor(Date.now() / 1000) + 3600 }) } };
    if (ruta === "/sql") return { estado: 200, cuerpo: (await db.query(cuerpo.sql)).rows };
    if (ruta === "/conf") return { estado: 200, cuerpo: Object.assign(conf, cuerpo, cuerpo.mailsPorHora === null ? { mailsPorHora: Infinity } : {}) };
    if (ruta === "/ia") return { estado: 200, cuerpo: { n: estado.ia.push(...cuerpo) } };
    if (ruta === "/mp") {
      if (cuerpo?.falla !== undefined) estado.fallaMP = cuerpo.falla;
      if (cuerpo?.autorizar) Object.assign(estado.suscripciones.get(cuerpo.autorizar), { status: "authorized", next_payment_date: new Date(Date.now() + 30 * 86_400_000).toISOString() });
      return { estado: 200, cuerpo: { suscripciones: [...estado.suscripciones.values()], pedidos: estado.pedidosMP } };
    }
    if (ruta === "/estado") return { estado: 200, cuerpo: { mailsDeCodigo: estado.mailsDeCodigo, mails: estado.mails, pedidosIA: estado.pedidosIA } };
    return { estado: 404 };
  }

  const servidor = createServer(async (req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${puerto}`);
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization, apikey, content-type, prefer, x-client-info, x-supabase-api-version, accept-profile, content-profile, range", "access-control-allow-methods": "*, GET, POST, PATCH, PUT, DELETE, HEAD", "access-control-expose-headers": "content-range" };
    if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
    const trozos = [];
    for await (const t of req) trozos.push(t);
    let r;
    try {
      const texto = Buffer.concat(trozos).toString();
      const cuerpo = texto ? JSON.parse(texto) : null;
      const token = req.headers.authorization?.replace(/^Bearer /, "") ?? null;
      const ruta = url.pathname;
      if (ruta.startsWith("/__/")) r = await paraTests(ruta.slice(3), url, cuerpo);
      else if (ruta.startsWith("/mp/")) r = mercadoPago(req, ruta.slice(3), url, cuerpo);
      else if (ruta.startsWith("/resend/")) r = { estado: 200, cuerpo: { id: randomUUID(), n: estado.mails.push(cuerpo) } };
      else if (ruta.startsWith("/anthropic/")) return claude(res, cuerpo);
      else {
        if (conf.demora) await new Promise((ok) => setTimeout(ok, conf.demora));
        if (conf.base === "caida") r = { estado: 503, cuerpo: { message: "base caída (prueba)" } };
        else if (ruta.startsWith("/auth/v1/")) r = await auth(req, url, cuerpo, token);
        else if (ruta.startsWith("/rest/v1/")) {
          const datos = leerJwt(token);
          if (token?.includes(".") && !datos) r = { estado: 401, cuerpo: { code: "PGRST303", message: "JWT expired" } };
          else r = await rest(db, token === CLAVE_SECRETA_FALSA ? { rol: "service_role" } : datos ? { rol: "authenticated", datos } : { rol: "anon" }, req, url, cuerpo);
        } else r = { estado: 404, cuerpo: { message: `ruta sin soporte: ${ruta}` } };
      }
    } catch (e) {
      r = { estado: ESTADO_DE_ERROR[e.code] ?? 400, cuerpo: { code: e.code ?? "PRUEBA", message: e.message, details: e.detail ?? null, hint: null } };
      if (!ESTADO_DE_ERROR[e.code] && e.code !== "P0001") console.error("[supabase falso]", req.method, req.url, e.message);
    }
    res.writeHead(r.estado, { ...cors, "content-type": "application/json", ...(r.encabezados ?? {}) });
    res.end(r.cuerpo === undefined || req.method === "HEAD" || r.estado === 204 ? undefined : JSON.stringify(r.cuerpo));
  });
  await new Promise((ok) => servidor.listen(puerto, "127.0.0.1", ok));
  return { db, cerrar: () => new Promise((ok) => servidor.close(() => db.close().then(ok))) };
}

if (process.argv[1] === import.meta.filename) {
  await levantarFalso();
  console.log(`Supabase de prueba en http://127.0.0.1:${PUERTO_FALSO}`);
}
