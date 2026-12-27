/**
 * Simula muchas personas usando el sitio a la vez. Solo contra esta compu: se niega a correr contra otra dirección.
 *
 *   MEDIR=1 pnpm entorno                          (en otra terminal)
 *   node tests/carga/visitas.mjs 200 40           200 personas durante 40 segundos
 *   node tests/carga/visitas.mjs 1000 40 pico     las 1000 entran en el mismo segundo
 *   node tests/carga/visitas.mjs 50 15 ruta /dolar     sin pausas y sobre una sola dirección: cuánto aguanta
 *
 * Cada persona abre una página, la mira entre 5 y 15 segundos y pasa a otra. No se piden los archivos fijos (JavaScript,
 * tipografías) ni las precargas: en producción los contesta la red de Vercel, no nuestro servidor.
 */
import { existsSync, readFileSync } from "node:fs";
import { Agent, request } from "node:http";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { ARCHIVO } from "./medir.mjs";

const [personas = 50, segundos = 40] = process.argv.slice(2, 4).map(Number);
const modo = process.argv[4] ?? "gradual";
const rutaFija = process.argv[5];
const BASE = new URL(process.env.BASE ?? "http://localhost:3100");
if (!["localhost", "127.0.0.1"].includes(BASE.hostname)) throw new Error("Las pruebas de carga corren solo en esta compu.");

// El sitio escucha en ::1. Sin fijarlo, Node prueba también 127.0.0.1 si tarda más de 250 ms, y lo cuenta como error.
const agente = new Agent({ keepAlive: true, maxSockets: Infinity, family: 6, autoSelectFamily: false });
const azar = (n) => Math.floor(Math.random() * n);
const elegir = (lista) => lista[azar(lista.length)];
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

const FICHAS = ["AAPL", "GGAL", "AL30", "BTC"];
/** Peso y dirección. Las fichas pesan mucho: son las que más se comparten y las que más aparecen en Google. */
const PAGINAS = [
  [25, () => "/"],
  [14, () => "/dolar"],
  [5, () => "/dolar/comprar"],
  [9, () => "/pesos/billeteras"],
  [4, () => "/pesos/plazo-fijo"],
  [3, () => "/pesos/lecaps"],
  [9, () => "/mercados"],
  [3, () => "/mercados/acciones"],
  [3, () => "/mercados/cripto"],
  [16, () => `/activo/${elegir(FICHAS)}`],
  [1, () => "/mercados/comparar?t=AAPL,GGAL,BTC"],
  [4, () => "/calculadoras/metas"],
  [4, () => "/cartera"],
];
const TOTAL = PAGINAS.reduce((s, [p]) => s + p, 0);
function pagina() {
  let n = azar(TOTAL);
  for (const [peso, ruta] of PAGINAS) if ((n -= peso) < 0) return ruta();
}
const IDS = ["cedear:AAPL", "accion:GGAL", "bono:AL30", "cripto:BTC"];

const medidas = []; // [grupo, ms, estado, bytes]
let enVuelo = 0;
let maximoEnVuelo = 0;
function pedir(ruta, grupo, otraVez = false) {
  return new Promise((ok) => {
    const t = performance.now();
    maximoEnVuelo = Math.max(maximoEnVuelo, ++enVuelo);
    let bytes = 0;
    const listo = (estado, porque = "") => {
      enVuelo--;
      medidas.push([grupo, performance.now() - t, estado || porque, bytes]);
      ok(estado);
    };
    const r = request({ host: BASE.hostname, port: BASE.port, path: ruta, agent: agente, headers: { "user-agent": "Mozilla/5.0 (prueba de carga)", accept: "text/html,application/json" }, timeout: 60_000 }, (res) => {
      res.on("data", (d) => (bytes += d.length));
      res.on("end", () => listo(res.statusCode));
      res.on("error", (e) => listo(0, e.code ?? "cortada"));
    });
    r.on("timeout", () => r.destroy(new Error("sin respuesta en 60 s")));
    r.on("error", (e) => {
      // La conexión guardada se venció justo antes de usarla: el navegador reintenta solo, y la persona no se entera.
      if (e.code === "ECONNRESET" && r.reusedSocket && !otraVez) {
        enVuelo--;
        return pedir(ruta, grupo, true).then(ok);
      }
      listo(0, e.code ?? e.message);
    });
    r.end();
  });
}
const grupoDe = (r) => (r.startsWith("/activo") ? "ficha (/activo/…)" : r.startsWith("/mercados/comparar") ? "comparar" : r.startsWith("/api") ? r.split("?")[0] : "páginas guardadas");

const fin = Date.now() + segundos * 1000;
async function persona(i) {
  // De a poco: entran repartidas en el primer tercio. En un pico entran todas dentro de un segundo.
  await dormir(modo === "pico" ? azar(1000) : (i / personas) * segundos * 333);
  while (Date.now() < fin) {
    if (rutaFija) {
      await pedir(rutaFija, rutaFija);
      continue;
    }
    const ruta = pagina();
    await pedir(ruta, grupoDe(ruta));
    if (ruta === "/cartera") await pedir(`/api/cartera/precios?ids=${IDS.slice(0, 1 + azar(4)).join(",")}`, "/api/cartera/precios");
    if (azar(3) === 0) await pedir("/api/pulso", "/api/pulso");
    if (azar(12) === 0) await pedir("/api/alertas/mercado", "/api/alertas/mercado");
    await dormir(Math.min(5000 + azar(10_000), Math.max(0, fin - Date.now())));
  }
}

const atrasoPropio = monitorEventLoopDelay({ resolution: 10 });
atrasoPropio.enable();
const desde = Date.now();
await Promise.all(Array.from({ length: personas }, (_, i) => persona(i)));
const duro = (Date.now() - desde) / 1000;

const pct = (l, p) => (l.length ? Math.round(l[Math.min(l.length - 1, Math.floor(l.length * p))]) : 0);
const fila = (nombre, ms) => {
  const t = ms.map((m) => m[1]).sort((a, b) => a - b);
  const mal = ms.filter((m) => typeof m[2] === "string" || m[2] >= 400);
  return { qué: nombre, pedidos: ms.length, "por s": +(ms.length / duro).toFixed(1), p50: pct(t, 0.5), p95: pct(t, 0.95), p99: pct(t, 0.99), máx: Math.round(t.at(-1) ?? 0), errores: mal.length, códigos: [...new Set(mal.map((m) => m[2]))].join(" "), "KB medio": Math.round(ms.reduce((s, m) => s + m[3], 0) / ms.length / 1024) };
};
const grupos = [...new Set(medidas.map((m) => m[0]))];
console.log(`\n${personas} personas, ${segundos} s, ${modo}${rutaFija ? ` ${rutaFija}` : ""}. Tiempos en milisegundos.`);
console.table([fila("TODO", medidas), ...grupos.map((g) => fila(g, medidas.filter((m) => m[0] === g))).sort((a, b) => b.pedidos - a.pedidos)]);
if (existsSync(ARCHIVO)) {
  const s = readFileSync(ARCHIVO, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const durante = s.filter((x) => x.t >= desde && x.t <= desde + duro * 1000);
  if (durante.length) {
    const orden = (k) => durante.map((x) => x[k]).sort((a, b) => a - b);
    const [a, z] = [durante[0].salidas, durante.at(-1).salidas];
    const nuevas = Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v - (a[k] ?? 0)]).filter(([, v]) => v));
    console.log(`Servidor: procesador ${pct(orden("cpu"), 0.5)} % típico, ${orden("cpu").at(-1)} % máximo (100 = un núcleo) · memoria ${orden("mb").at(-1)} MB máximo · atraso ${pct(orden("atraso"), 0.5)} ms típico, ${orden("atraso").at(-1)} ms máximo`);
    console.log(`Pedidos a las fuentes: ${Object.values(nuevas).reduce((x, y) => x + y, 0)} ${JSON.stringify(nuevas)}`);
  }
}
console.log(`A la vez: hasta ${maximoEnVuelo} pedidos · atraso del simulador ${Math.round(atrasoPropio.percentile(99) / 1e6)} ms (si es alto, los tiempos de arriba salen inflados)`);
process.exit(0);
