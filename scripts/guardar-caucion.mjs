#!/usr/bin/env node
/**
 * Guarda la última rueda de caución de BYMA Data para los fines de semana y feriados: esos días BYMA contesta una lista
 * vacía y la web se quedaba con ArgentinaDatos, que viene atrasado, y marcaba la caución como desactualizada. Cuando BYMA
 * no trae nada, la web usa este archivo (`cargarPesos` en src/lib/data/servicios/pesos.ts) y lo lee igual que la
 * respuesta en vivo, con `normalizarCaucionesByma`.
 *
 * Lo corre GitHub Actions varias veces por día (.github/workflows/tasas-diarias.yml) y se puede correr a mano:
 * `node scripts/guardar-caucion.mjs`. Sin dependencias: Node 20+.
 *
 * Escribe dos archivos en data/historico/caucion/:
 * - byma.json, la última rueda: { "guardado": "<ISO>", "filas": [<las filas en pesos, como las da BYMA>] }. Nunca lo
 *   pisa con una respuesta vacía ni con una rueda más vieja (ver `debeGuardar`);
 * - AAAA-MM.json, el historial: { "AAAA-MM-DD": { "hasta": "16:59", "plazos": { "1": { tna, ultima, monto } } } }. Una
 *   entrada por rueda, con la última foto que se tomó de ese día (ver `diaDeCaucion`).
 * Fuente: BYMA Data, POST free/cauciones con el encabezado "Options: renta-fija" (verificada el 06/12/2026).
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { pedirJson } from "./pedir.mjs";

const URL_CAUCIONES = "https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/cauciones";
const CARPETA = join(process.cwd(), "data", "historico", "caucion");
const ARCHIVO = join(CARPETA, "byma.json");
/** Los campos que lee la web (`bymaCaucionesSchema` en src/lib/data/schemas). */
const CAMPOS = ["symbol", "underlyingSymbol", "maturityDate", "daysToMaturity", "trade", "vwap", "volumeAmount", "previousSettlementPrice", "tradeHour"];

const positivo = (x) => typeof x === "number" && Number.isFinite(x) && x > 0;

/** Solo las cauciones en pesos con algo para leer (una tasa del día o el cierre anterior), con los campos que usa la web. */
export function filasDePesos(respuesta) {
  if (!Array.isArray(respuesta)) throw new Error("BYMA cambió de forma: no devolvió una lista");
  return respuesta
    .filter((f) => f?.underlyingSymbol === "PESOS" && /^\d{4}-\d{2}-\d{2}/.test(f.maturityDate ?? "") && typeof f.daysToMaturity === "number")
    .filter((f) => positivo(f.vwap) || positivo(f.trade) || positivo(f.previousSettlementPrice))
    .map((f) => Object.fromEntries(CAMPOS.filter((c) => f[c] !== undefined).map((c) => [c, f[c]])))
    .sort((a, b) => a.maturityDate.localeCompare(b.maturityDate));
}

/**
 * La rueda desde la que BYMA cuenta los días (el vencimiento menos los días que faltan; la más reciente) y si ya hubo
 * operaciones. Sin operaciones, las filas traen el cierre de la rueda anterior.
 */
function rueda(filas) {
  const base = filas
    .map((f) => {
      const d = new Date(`${f.maturityDate.slice(0, 10)}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() - f.daysToMaturity);
      return d.toISOString().slice(0, 10);
    })
    .sort()
    .at(-1);
  const operada = filas.some((f) => positivo(f.volumeAmount) && (positivo(f.vwap) || positivo(f.trade)));
  return { base, operada };
}

/**
 * ¿Las filas nuevas reemplazan a las guardadas? Solo si traen algo, no son iguales y no son de una rueda más vieja. En la
 * misma rueda, las que ya operaron le ganan al cierre anterior (antes de que abra), y no al revés.
 */
export function debeGuardar(nuevas, guardadas) {
  if (nuevas.length === 0) return false;
  if (!guardadas || guardadas.length === 0) return true;
  if (JSON.stringify(nuevas) === JSON.stringify(guardadas)) return false;
  const n = rueda(nuevas);
  const g = rueda(guardadas);
  if (n.base !== g.base) return n.base > g.base;
  return n.operada || !g.operada;
}

/** BYMA mezcla escalas según el campo (0,215 o 21,5). Igual que `comoFraccion`, en src/lib/data/servicios/pesos.ts. */
const fraccion = (x) => (positivo(x) ? Math.round((x > 3 ? x / 100 : x) * 1e6) / 1e6 : null);

/**
 * La entrada del historial: la rueda y, por cada plazo en días que operó, la tasa promedio ponderada por monto (`tna`, la
 * que muestra la web), la de la última operación (`ultima`) y el monto. `hasta` es la hora de la última operación: dice si
 * la foto llegó al cierre (17:00) o es de media rueda. null si todavía no operó nada.
 */
export function diaDeCaucion(filas) {
  if (filas.length === 0) return null;
  const { base, operada } = rueda(filas);
  if (!operada) return null;
  const operadas = filas.filter((f) => positivo(f.volumeAmount) && (positivo(f.vwap) || positivo(f.trade)));
  const plazos = {};
  for (const f of operadas) {
    const plazo = Math.round((Date.parse(f.maturityDate.slice(0, 10)) - Date.parse(base)) / 86_400_000);
    if (plazo > 0) plazos[plazo] = { tna: fraccion(f.vwap) ?? fraccion(f.trade), ultima: fraccion(f.trade), monto: Math.round(f.volumeAmount) };
  }
  if (Object.keys(plazos).length === 0) return null;
  const hasta = operadas.map((f) => f.tradeHour ?? "").sort().at(-1);
  return { fecha: base, dia: { hasta: hasta ? hasta.slice(0, 5) : null, plazos } };
}

/** Suma la rueda al archivo de su mes, si no está o si la foto nueva llega hasta más tarde. Devuelve si cambió algo. */
export async function guardarEnHistorial(filas, carpeta = CARPETA) {
  const entrada = diaDeCaucion(filas);
  if (!entrada) return false;
  const archivo = join(carpeta, `${entrada.fecha.slice(0, 7)}.json`);
  let mes = {};
  try {
    mes = JSON.parse(await readFile(archivo, "utf8"));
  } catch {
    // Primera rueda del mes.
  }
  const previa = mes[entrada.fecha];
  if (previa && ((previa.hasta ?? "") > (entrada.dia.hasta ?? "") || JSON.stringify(previa) === JSON.stringify(entrada.dia))) return false;
  mes[entrada.fecha] = entrada.dia;
  // Una línea por día: el archivo queda chico y los cambios se leen fácil en git.
  const cuerpo = Object.entries(mes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, dia]) => ` ${JSON.stringify(fecha)}: ${JSON.stringify(dia)}`)
    .join(",\n");
  await writeFile(archivo, `{\n${cuerpo}\n}\n`);
  console.log(`Historial: rueda del ${entrada.fecha} hasta las ${entrada.dia.hasta}, ${Object.keys(entrada.dia.plazos).length} plazos.`);
  return true;
}

async function main() {
  const respuesta = await pedirJson(URL_CAUCIONES, {
    method: "POST",
    headers: { "content-type": "application/json", Options: "renta-fija" },
    body: JSON.stringify({ "Content-Type": "application/json" }),
  });
  const nuevas = filasDePesos(respuesta);

  let guardadas = [];
  try {
    guardadas = JSON.parse(await readFile(ARCHIVO, "utf8")).filas ?? [];
  } catch {
    // Todavía no hay nada guardado.
  }

  if (nuevas.length === 0) {
    console.log("BYMA no informó cauciones en pesos (fin de semana, feriado o fuera de horario): queda la rueda guardada.");
    return;
  }
  await guardarEnHistorial(nuevas);
  if (!debeGuardar(nuevas, guardadas)) {
    console.log("La rueda guardada es igual o más completa: no se cambia.");
    return;
  }
  await writeFile(ARCHIVO, `${JSON.stringify({ guardado: new Date().toISOString(), filas: nuevas }, null, 1)}\n`);
  const { base, operada } = rueda(nuevas);
  console.log(`Guardadas ${nuevas.length} cauciones en pesos (rueda ${base}, ${operada ? "con operaciones" : "cierre anterior"}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
