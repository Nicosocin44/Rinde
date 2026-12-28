/**
 * Se carga antes que Next (node --import) y reemplaza la salida a internet del servidor. Nada sale de la compu, salvo al
 * grabar: `RINDE_FUENTES=grabar` hace un pedido a cada fuente, como cualquier visita al sitio, y guarda la respuesta.
 *
 * - Supabase, Mercado Pago, Resend y Anthropic van al servidor de prueba (supabase-falso.mjs).
 * - Las fuentes de datos contestan lo grabado. `modo.json` permite romperlas por dominio:
 *   caida (503), muda (no contesta), basura (HTML), vacia ({} o []), ceros (todos los números en 0), vieja (fechas de hace 12 días).
 * - `"adelantar": 7200` corre el reloj del servidor esos segundos: así se ve qué dice el sitio cuando una fuente lleva horas caída.
 * - Todo lo demás se corta y queda anotado en `sin-grabar.log`.
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CARPETA = join(import.meta.dirname, "grabado");
const MODO = join(CARPETA, "modo.json");
const grabar = process.env.RINDE_FUENTES === "grabar";
const PROPIOS = { "api.mercadopago.com": "/mp", "api.resend.com": "/resend", "api.anthropic.com": "/anthropic" };
const real = globalThis.fetch;
mkdirSync(CARPETA, { recursive: true });

const sinFechas = (s) => s.replace(/\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?/g, "FECHA").replace(/\b1[789]\d{8}(\d{3})?\b/g, "INSTANTE");
const archivo = (clave) => join(CARPETA, `${createHash("sha1").update(clave).digest("hex").slice(0, 20)}.json`);

let modo = {};
let leido = 0;
function modos() {
  if (!existsSync(MODO)) return {};
  const t = statSync(MODO).mtimeMs;
  if (t !== leido) {
    leido = t;
    modo = JSON.parse(readFileSync(MODO, "utf8"));
  }
  return modo;
}

// El reloj del servidor, corrido lo que diga modo.json.
const Reloj = Date;
let corrido = 0;
const ahora = () => Reloj.now() + corrido;
if (!grabar)
  globalThis.Date = new Proxy(Reloj, {
    construct: (T, a, nuevo) => Reflect.construct(T, a.length ? a : [ahora()], nuevo === globalThis.Date ? T : nuevo),
    apply: () => new Reloj(ahora()).toString(),
    get: (T, k) => (k === "now" ? ahora : T[k]),
  });
if (!grabar) setInterval(() => (corrido = (modos().adelantar ?? 0) * 1000), 200).unref();

const enCeros = (x) => (typeof x === "number" ? 0 : Array.isArray(x) ? x.map(enCeros) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enCeros(v)])) : x);
const atrasar = (texto) =>
  texto
    .replace(/\d{4}-\d{2}-\d{2}/g, (f) => new Date(Date.parse(`${f}T00:00:00Z`) - 12 * 86_400_000).toISOString().slice(0, 10))
    .replace(/\b(1[789]\d{8})(\d{3})?\b/g, (_, s, ms) => `${Number(s) - 12 * 86_400}${ms ?? ""}`);

/** Cuántos pedidos salieron a cada lado (lo lee tests/carga/medir.mjs). */
const salidas = (globalThis.__salidas = {});
const contar = (a) => (salidas[a] = (salidas[a] ?? 0) + 1);

/**
 * Las cotizaciones se graban una vez por día y el sitio descarta las de hace horas: a las horas de estas fuentes se les
 * suma lo que pasó desde que se grabaron, como si contestaran ahora. (Atrasar el reloj del sitio no sirve: Next cree que
 * todas las páginas están vencidas y las rearma en cada visita.)
 */
const CON_HORA = ["criptoya.com", "dolarapi.com", "comparadolar.ar"];
const ponerAlDia = (texto, grabado) => {
  const suma = Reloj.now() - grabado;
  const reciente = (ms) => ms <= grabado + 60_000 && ms > grabado - 86_400_000;
  return texto
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})/g, (x) => (reciente(Date.parse(x)) ? new Reloj(Date.parse(x) + suma).toISOString() : x))
    .replace(/\b1[789]\d{8}(\d{3})?\b/g, (x, ms) => (reciente(ms ? +x : +x * 1000) ? String(ms ? +x + suma : Math.round(+x + suma / 1000)) : x));
};
/** Lo grabado, ya leído: así las pruebas de carga miden el sitio y no este archivo. */
const leidos = new Map();
const leer = (f) => leidos.get(f) ?? (leidos.set(f, { ...JSON.parse(readFileSync(f, "utf8")), grabado: statSync(f).mtimeMs }), leidos.get(f));

const anotar = (linea) => appendFileSync(join(CARPETA, "sin-grabar.log"), `${linea}\n`);

globalThis.fetch = async function fetchDePrueba(entrada, init) {
  const pedido = entrada instanceof Request ? entrada : null;
  const url = new URL(pedido ? pedido.url : String(entrada));
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    if (url.port === "54321") contar("base");
    return real(entrada, init);
  }
  contar(url.hostname);
  const propio = PROPIOS[url.hostname];
  if (propio) return real(`http://127.0.0.1:54321${propio}${url.pathname}${url.search}`, pedido ? { method: pedido.method, headers: pedido.headers, body: await pedido.text() } : init);

  const metodo = init?.method ?? pedido?.method ?? "GET";
  const cuerpo = typeof init?.body === "string" ? init.body : pedido && metodo !== "GET" ? await pedido.clone().text() : "";
  const clave = `${metodo} ${url.href} ${cuerpo}`;

  if (grabar) {
    const r = await real(entrada, init);
    const datos = Buffer.from(await r.arrayBuffer());
    const copia = JSON.stringify({ clave, estado: r.status, tipo: r.headers.get("content-type"), cuerpo: datos.toString("base64") });
    writeFileSync(archivo(clave), copia);
    writeFileSync(archivo(sinFechas(clave)), copia);
    return new Response([204, 304].includes(r.status) ? null : datos, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "application/json" } });
  }

  const falla = Object.entries(modos()).find(([dominio]) => dominio === "*" || url.hostname.endsWith(dominio))?.[1];
  if (falla === "caida") return new Response("Service Unavailable", { status: 503 });
  if (falla === "muda") {
    const s = init?.signal ?? pedido?.signal;
    return new Promise((_, no) => (s ? s.addEventListener("abort", () => no(s.reason), { once: true }) : setTimeout(() => no(new TypeError("fetch failed")), 15_000)));
  }
  if (falla === "basura") return new Response("<html><body>Error 1020</body></html>", { status: 200, headers: { "content-type": "text/html" } });

  const f = [archivo(clave), archivo(sinFechas(clave))].find(existsSync);
  if (!f) {
    anotar(clave.slice(0, 300));
    throw new TypeError("fetch failed");
  }
  const g = leer(f);
  let datos = Buffer.from(g.cuerpo, "base64");
  if (CON_HORA.some((d) => url.hostname.endsWith(d))) datos = Buffer.from(ponerAlDia(datos.toString(), g.grabado));
  if (falla === "vieja") datos = Buffer.from(atrasar(datos.toString()));
  if ((falla === "ceros" || falla === "vacia") && (g.tipo ?? "").includes("json")) {
    const x = JSON.parse(datos.toString());
    datos = Buffer.from(JSON.stringify(falla === "ceros" ? enCeros(x) : Array.isArray(x) ? [] : {}));
  }
  return new Response([204, 304].includes(g.estado) ? null : datos, { status: g.estado, headers: { "content-type": g.tipo ?? "application/json" } });
};
