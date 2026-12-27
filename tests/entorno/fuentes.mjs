/**
 * Qué ve la gente cuando las fuentes de datos fallan. Rompe todas las fuentes de varias maneras y rearma cada
 * pantalla. Falla si alguna se cae, si aparece un número roto (NaN, Infinity) o un cero que con las
 * fuentes bien no estaba, o si un dato viejo dice "En vivo".
 *
 *   node tests/entorno/fuentes.mjs [caida-larga caida basura vacia ceros vieja]   (con el sitio ya compilado)
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { esperar, PUERTO, rutas, servir } from "./levantar.mjs";

const RAIZ = join(import.meta.dirname, "..", "..");
const MODO = join(import.meta.dirname, "grabado", "modo.json");
const romper = (m) => writeFileSync(MODO, JSON.stringify(m ? { "*": m } : {}));
// Con este encabezado Next rearma la página en el momento y sin su caché de datos: el peor caso.
const { previewModeId } = JSON.parse(readFileSync(join(RAIZ, ".next", "prerender-manifest.json"), "utf8")).preview;

const texto = (html) =>
  html
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/g, " ")
    .replace(/\s+/g, " ");

const CERO = /(?:US)?\$ 0(?:,0+)?(?![\d.,])|(?<![\d.,])0(?:,0+)? %/g;
const SIN_DATO = /No pudimos (?:traer|conectarnos|cargar)|La fuente (?:está caída|no respondió|cambió)|no (?:está|están) disponibles?|Sin datos/i;

async function visitar(ruta, forzar = true) {
  const t = Date.now();
  const pedir = () => fetch(`http://localhost:${PUERTO}${ruta}`, { headers: forzar ? { "x-prerender-revalidate": previewModeId } : {}, signal: AbortSignal.timeout(60_000) });
  // Entre caso y caso el servidor se reinicia: si quedó una conexión del anterior, se corta y se pide de nuevo.
  const r = await pedir().catch(pedir).catch((e) => ({ status: 0, text: async () => `${e} ${e.cause ?? ""}` }));
  const cuerpo = await r.text();
  const t2 = ruta.startsWith("/api") ? cuerpo : texto(cuerpo);
  return { ruta, estado: r.status, ms: Date.now() - t, texto: t2, ceros: (t2.match(CERO) ?? []).length, roto: /\bNaN\b|Infinity|undefined|\[object/.test(t2), sinDato: SIN_DATO.test(t2) || /"ok":false/.test(t2), viejo: /Desactualizado|Último dato/.test(t2) || /"status":"stale"/.test(t2), enVivo: /En vivo/.test(t2) };
}
async function recorrer(lista, forzar) {
  const cola = [...lista];
  const res = [];
  await Promise.all([1, 2, 3, 4].map(async () => { while (cola.length) res.push(await visitar(cola.shift(), forzar)); }));
  return new Map(res.map((x) => [x.ruta, x]));
}

const problemas = [];
const tabla = [];
const todas = rutas();
/** Pantallas donde "En vivo" es una explicación, no el estado de un dato. */
const EXPLICAN = new Set(["/metodologia"]);

function anotar(caso, r, bien, { viejo = false } = {}) {
  volcar(caso, r);
  const v = [...r.values()];
  for (const x of v) {
    const con = bien?.get(x.ruta);
    // Una API que no tiene el dato contesta 502 (y no se guarda en caché): la pantalla muestra su error. Una página, nunca.
    if (x.estado !== 200 && !(x.estado === 502 && x.ruta.startsWith("/api/"))) problemas.push(`${caso} ${x.ruta}: responde ${x.estado}`);
    if (x.roto) problemas.push(`${caso} ${x.ruta}: número roto`);
    if (con && x.ceros > con.ceros && !x.ruta.startsWith("/api")) problemas.push(`${caso} ${x.ruta}: ${x.ceros - con.ceros} ceros nuevos (${[...new Set(x.texto.match(new RegExp(`.{0,50}(?:${CERO.source})`, "g")))].slice(0, 3).join(" | ")})`);
    if (viejo && x.enVivo && !EXPLICAN.has(x.ruta)) problemas.push(`${caso} ${x.ruta}: dice "En vivo" (…${x.texto.match(/.{0,60}En vivo/)[0]})`);
  }
  const ms = v.map((x) => x.ms).sort((a, b) => a - b);
  tabla.push({ caso, rutas: v.length, "sin dato": v.filter((x) => x.sinDato).length, "avisan viejo": v.filter((x) => x.viejo).length, "En vivo": v.filter((x) => x.enVivo).length, "mediana ms": ms[ms.length >> 1], "peor ms": ms.at(-1) });
}

/** Un servidor nuevo, sin nada en memoria ni en la caché de datos. */
async function enFrio(fn) {
  rmSync(join(RAIZ, ".next", "cache", "fetch-cache"), { recursive: true, force: true });
  const sitio = await servir();
  try {
    await esperar(`http://localhost:${PUERTO}/no-existe`);
    await fn();
  } finally {
    romper(null);
    await sitio.cerrar();
  }
}

const pedidos = process.argv.slice(2);
/** Para comparar a mano qué dice una pantalla en cada caso: VOLCAR=carpeta. */
const volcar = (caso, r) => process.env.VOLCAR && writeFileSync(join(process.env.VOLCAR, `${caso.replace(/\W+/g, "-")}.json`), JSON.stringify(Object.fromEntries([...r].map(([k, x]) => [k, x.texto])), null, 1));
const toca = (caso) => pedidos.length === 0 || pedidos.includes(caso);
let bien;
// Todo bien, y después la fuente se cae: a las 2 horas y a los 3 días. Siempre va: "bien" es la referencia.
await enFrio(async () => {
  bien = await recorrer(todas);
  if ([...bien.values()].some((x) => x.estado !== 200)) throw new Error("Con las fuentes bien ya falla algo: " + [...bien.values()].filter((x) => x.estado !== 200).map((x) => `${x.ruta} ${x.estado} ${x.ms} ms ${x.texto.slice(0, 120)}`).join(", "));
  anotar("bien", bien);
  if (!toca("caida-larga")) return;
  for (const [caso, adelantar] of [["caída hace 2 h", 7200], ["caída hace 3 días", 3 * 86_400]]) {
    writeFileSync(MODO, JSON.stringify({ adelantar, "*": "caida" }));
    await new Promise((ok) => setTimeout(ok, 400));
    anotar(caso, await recorrer(todas), bien, { viejo: true });
  }
});
for (const modo of ["caida", "basura", "vacia", "ceros", "vieja"].filter(toca))
  await enFrio(async () => {
    romper(modo);
    const r = await recorrer(todas);
    anotar(`${modo}, en frío`, r, bien, { viejo: modo === "vieja" });
  });
console.table(tabla);
console.log(problemas.length ? `\n${problemas.length} problemas:\n- ${problemas.join("\n- ")}` : "\nSin problemas.");
process.exit(problemas.length ? 1 : 0);
