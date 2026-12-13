#!/usr/bin/env node
/**
 * Guarda la última rueda de caución de BYMA Data para los fines de semana y feriados: esos días BYMA contesta una lista
 * vacía y la web se quedaba con ArgentinaDatos, que viene atrasado, y marcaba la caución como desactualizada. Cuando BYMA
 * no trae nada, la web usa este archivo (`cargarPesos` en src/lib/data/servicios/pesos.ts) y lo lee igual que la
 * respuesta en vivo, con `normalizarCaucionesByma`.
 *
 * Lo corre GitHub Actions cada hora de los días hábiles, para que alguna corrida caiga con la rueda abierta aunque GitHub
 * las largue con horas de demora (.github/workflows/caucion-diaria.yml), y otra vez
 * con las tasas del día (.github/workflows/tasas-diarias.yml). Se puede correr a mano: `node scripts/guardar-caucion.mjs`.
 *
 * Escribe data/historico/caucion/byma.json: { "guardado": "<ISO>", "filas": [<las filas en pesos, como las da BYMA>] }.
 * Nunca lo pisa con una respuesta vacía ni con una rueda más vieja (ver `debeGuardar`). Sin dependencias: Node 20+.
 * Fuente: BYMA Data, POST free/cauciones con el encabezado "Options: renta-fija" (verificada el 06/12/2026).
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const URL_CAUCIONES = "https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/cauciones";
const ARCHIVO = join(process.cwd(), "data", "historico", "caucion", "byma.json");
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

async function main() {
  const r = await fetch(URL_CAUCIONES, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", Options: "renta-fija" },
    body: JSON.stringify({ "Content-Type": "application/json" }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`BYMA respondió ${r.status}`);
  const nuevas = filasDePesos(await r.json());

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
