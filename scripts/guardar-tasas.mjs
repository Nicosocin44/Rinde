#!/usr/bin/env node
/**
 * Guarda las tasas del día para armar el historial que hoy no publica nadie: plazo fijo por banco, billeteras y
 * cuentas remuneradas, fondos money market (Mercado Pago y Ualá rinden con uno) y LECAPs/BONCAPs. Lo corre GitHub
 * Actions varias veces por día (.github/workflows/tasas-diarias.yml) y se puede correr a mano:
 * `node scripts/guardar-tasas.mjs`.
 *
 * Escribe data/historico/tasas/AAAA-MM.json ({ "AAAA-MM-DD": { plazoFijo, cuentas, fondos, letras } }) y regenera el
 * índice. La fecha es la de la rueda de la que salen los datos, no la del momento en que corre (ver scripts/rueda.mjs).
 * Cada corrida completa o mejora la foto del día, parte por parte (ver `combinarFoto`). Sin dependencias: Node 20+.
 * Fuente: ArgentinaDatos (verificada el 18/11/2026; los fondos, que la toma de la CNV, el 17/12/2026).
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { pedirJson } from "./pedir.mjs";
import { cargarDiasSinRueda, fechaDeLaRueda, fechaEnArgentina, ruedaAbierta } from "./rueda.mjs";

const BASE = "https://api.argentinadatos.com/v1";
const CARPETA = join(process.cwd(), "data", "historico", "tasas");

const traer = (ruta) => pedirJson(`${BASE}/${ruta}`);

const numero = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
/** Tasas plausibles (fracción): descarta ceros, negativos y valores rotos (como la letra dual con TEA −70 %). */
const tasa = (x) => {
  const v = numero(x);
  return v !== null && v > 0 && v < 3 ? Math.round(v * 1e6) / 1e6 : null;
};

async function plazoFijo() {
  const lista = await traer("finanzas/tasas/plazoFijo");
  const salida = {};
  for (const b of lista) {
    const clientes = tasa(b.tnaClientes);
    const noClientes = tasa(b.tnaNoClientes);
    if (b.entidad && (clientes || noClientes)) salida[b.entidad] = { tna: clientes, tnaNoClientes: noClientes };
  }
  return salida;
}

async function cuentas() {
  const lista = await traer("finanzas/fci/otros/ultimo");
  const salida = {};
  for (const c of lista) {
    const tna = tasa(c.tna);
    if (c.fondo && tna) salida[c.fondo] = { tna, tope: numero(c.tope) || null, fecha: c.fecha ?? null };
  }
  return salida;
}

/**
 * Los fondos money market en pesos: la TNA de los últimos 7 días (la misma cuenta que `normalizarFondos`, en la web) y el
 * valor de la cuotaparte con su fecha, que permite calcular cuánto rindió el fondo entre dos días cualquiera. Una clase
 * por fondo: la A, que es la de las personas; si no hay, la de mayor patrimonio.
 */
export function tasasDeFondos(lista) {
  const elegidos = new Map();
  for (const f of lista) {
    if (f.tipoRenta !== "Mercado de Dinero" || !f.moneda?.startsWith("Peso")) continue;
    const { valorCuotaparte: vcp, ultimos7Dias, diasUltimos7Dias: dias } = f.rendimientos ?? {};
    const tna = numero(ultimos7Dias) && numero(dias) ? tasa((ultimos7Dias / 100) * (365 / dias)) : null;
    if (!tna || !numero(vcp) || !numero(f.patrimonio)) continue;
    const [fondo, clase = ""] = f.nombre.split(/\s+-\s+/);
    const esA = /^(clase\s+)?a$/i.test(clase);
    const previo = elegidos.get(fondo);
    if (previo && (previo.esA !== esA ? previo.esA : previo.patrimonio >= f.patrimonio)) continue;
    elegidos.set(fondo, { esA, patrimonio: f.patrimonio, dato: { tna, vcp, fecha: f.fecha ?? null } });
  }
  return Object.fromEntries([...elegidos].sort(([a], [b]) => a.localeCompare(b, "es")).map(([fondo, { dato }]) => [fondo, dato]));
}

async function fondos() {
  const { fondos: lista } = await traer("finanzas/fci/comparatasas");
  return tasasDeFondos(lista);
}

async function letras() {
  const { letras: lista } = await traer("finanzas/letras");
  const salida = {};
  for (const l of lista) {
    const tea = tasa(numero(l.teaPorcentaje) !== null ? l.teaPorcentaje / 100 : null);
    if (l.ticker && tea && numero(l.precioArs)) salida[l.ticker] = { precio: l.precioArs, tea, vencimiento: l.fechaVencimiento ?? null, dias: numero(l.diasAlVencimiento) };
  }
  return salida;
}

const vacia = (parte) => !parte || Object.keys(parte).length === 0;

/**
 * La foto de `rueda` después de sumarle lo que se bajó en `ahora`, parte por parte:
 *
 * - una parte que no se pudo bajar nunca borra la guardada;
 * - una que falta se completa siempre, aunque sea a la mañana siguiente;
 * - una que ya está la reemplaza otra del mismo día. Una tomada después no: las billeteras ya publican la tasa del día
 *   nuevo. Salvo las letras guardadas con la rueda abierta (`letrasSinCierre`), que esperan el precio de cierre, y ese
 *   sigue publicado hasta que abre la rueda siguiente.
 */
export function combinarFoto(guardada, nueva, { ahora, rueda, abierta }) {
  const mismoDia = fechaEnArgentina(ahora) === rueda;
  const elegir = (parte, provisoria = false) => (!vacia(nueva[parte]) && (vacia(guardada?.[parte]) || mismoDia || provisoria) ? nueva[parte] : (guardada?.[parte] ?? {}));
  const letras = elegir("letras", guardada?.letrasSinCierre);
  const fondos = elegir("fondos");
  const sinCierre = vacia(letras) ? false : letras === nueva.letras ? abierta : guardada?.letrasSinCierre;
  return {
    plazoFijo: elegir("plazoFijo"),
    cuentas: elegir("cuentas"),
    ...(vacia(fondos) ? {} : { fondos }),
    letras,
    ...(sinCierre ? { letrasSinCierre: true } : {}),
  };
}

async function main() {
  const ahora = new Date();
  const sinRueda = await cargarDiasSinRueda();
  const rueda = fechaDeLaRueda(ahora, sinRueda);
  const pedidos = { plazoFijo: plazoFijo(), cuentas: cuentas(), fondos: fondos(), letras: letras() };
  const resultados = await Promise.allSettled(Object.values(pedidos));
  const nueva = {};
  Object.keys(pedidos).forEach((parte, i) => {
    const r = resultados[i];
    if (r.status === "fulfilled") nueva[parte] = r.value;
    else {
      // Se guarda lo demás, pero la corrida queda en rojo: si una fuente deja de andar, hay que enterarse.
      console.error(`No se pudo bajar ${parte}: ${r.reason?.message}`);
      process.exitCode = 1;
    }
  });
  if (Object.values(nueva).every(vacia)) throw new Error("Ninguna fuente respondió: no se guarda nada en esta corrida");

  await mkdir(CARPETA, { recursive: true });
  const archivo = join(CARPETA, `${rueda.slice(0, 7)}.json`);
  let mes = {};
  try {
    mes = JSON.parse(await readFile(archivo, "utf8"));
  } catch {
    // Primer día del mes.
  }
  const foto = combinarFoto(mes[rueda], nueva, { ahora, rueda, abierta: ruedaAbierta(ahora, sinRueda) });
  if (JSON.stringify(foto) === JSON.stringify(mes[rueda])) {
    console.log(`La foto de la rueda del ${rueda} ya está completa: no cambia nada.`);
    return;
  }
  mes[rueda] = foto;
  const ordenado = Object.fromEntries(Object.entries(mes).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(archivo, `${JSON.stringify(ordenado, null, 1)}\n`);

  // Índice: importa cada mes, así la app los incluye en el build sin leer el disco en tiempo de ejecución.
  const meses = (await readdir(CARPETA)).filter((f) => /^\d{4}-\d{2}\.json$/.test(f)).sort();
  const indice = [
    "// Generado por scripts/guardar-tasas.mjs: no editar a mano.",
    'import type { FotoTasas } from "./tipos";',
    ...meses.map((m, i) => `import m${i} from "./${m}";`),
    "",
    "/** Una foto por día hábil de las tasas, desde que empezamos a guardarlas. */",
    `export const HISTORIAL_TASAS: Record<string, FotoTasas> = { ${meses.map((_, i) => `...(m${i} as Record<string, FotoTasas>)`).join(", ")} };`,
    "",
  ].join("\n");
  await writeFile(join(CARPETA, "index.ts"), indice);
  const cuantos = (parte) => Object.keys(foto[parte] ?? {}).length;
  console.log(`Guardadas las tasas de la rueda del ${rueda}: ${cuantos("plazoFijo")} bancos, ${cuantos("cuentas")} cuentas, ${cuantos("fondos")} fondos, ${cuantos("letras")} letras.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
