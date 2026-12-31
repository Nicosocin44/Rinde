import { z } from "zod";
import * as ad from "../adapters/argentinadatos";
import { API_BINANCE } from "../adapters/binance";
import * as d912 from "../adapters/data912";
import * as yahoo from "../adapters/yahoo";
import { conRespaldo } from "../cache";
import { traerJson } from "../http";
import { revalidar } from "../freshness";
import { DIVISIONES_AL } from "@data/ar/divisiones";
import { divisionesConocidas } from "@/lib/activos/divisiones";
import { conDivisiones, type Division } from "@/lib/calculos/activo";
import { diasEntre, habilesEntre, hoyAR } from "@/lib/calculos/fechas";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import { masLarga } from "./activos-qh";
import { cargarCotizaciones } from "./dolar";
import { cargarCripto } from "./mercados";
import { cargarPesos } from "./pesos";
import { mejoresDelDia } from "@/lib/rankings/pesos";
import { FUENTES, type OpcionPesos } from "../types";

/**
 * Precios para valuar una cartera: actuales (con variación del día) e históricos semanales de los últimos
 * 2 años (o desde la primera compra, si es anterior), más las series de referencia (MEP, IPC y tasa de plazo fijo a 30 días). El MEP de hoy es el de ahora, el mismo
 * que muestra la barra de arriba.
 */
export type PreciosCartera = {
  actuales: Record<string, { precio: number; variacion: number | null }>;
  /** CEDEARs y acciones, en unidades de hoy (ver `divisiones`). */
  historicos: Record<string, [string, number][]>;
  /** Cada vez que un CEDEAR o una acción se dividió. Falta en las respuestas guardadas de antes del 31/12/2026. */
  divisiones?: Record<string, Division[]>;
  /** Un MEP por semana, como los precios históricos: para valuar la cartera a una fecha pasada. */
  mep: [string, number][];
  /** El MEP de cada día: para pasar cada compra al dólar del día en que se hizo. */
  mepDiario: [string, number][];
  /** IPC mensual en fracción, con la fecha de fin de mes. */
  ipc: [string, number][];
  /** TNA promedio de depósitos a 30 días (fracción), BCRA. */
  pf30: [string, number][];
  mejores: { liquida: OpcionPesos | null; a30: OpcionPesos | null; lecaps: OpcionPesos[] };
  asOf: string;
};

const binanceSchema = z.array(z.tuple([z.number(), z.string(), z.string(), z.string(), z.string()]).rest(z.unknown()));

const hace2Anios = () => new Date(Date.now() - 730 * 86_400_000).toISOString().slice(0, 10);

/** El primer año con dólar MEP publicado. Antes no se puede pasar nada de una moneda a la otra. */
const PRIMER_ANIO = 2018;

/**
 * Desde cuándo hacen falta precios: 2 años, o el año de la primera compra si es anterior. Con solo 2 años, lo comprado
 * antes valía lo que costó hasta ese día: una línea chata y un salto. Arranca unos días antes de que empiece el año, para
 * que las compras de los primeros días (feriados) tengan el último cierre.
 */
export function desdeCuando(anio?: number): string {
  const dos = hace2Anios();
  const pedido = anio ? `${Math.max(anio, PRIMER_ANIO) - 1}-12-15` : dos;
  return pedido < dos ? pedido : dos;
}

/** Una muestra por semana (el último dato de cada semana) desde `desde`, más el último. */
function semanal(serie: [string, number][], desde: string): [string, number][] {
  const filtrada = serie.filter(([f, v]) => f >= desde && Number.isFinite(v) && v > 0);
  const porSemana = new Map<string, [string, number]>();
  for (const p of filtrada) {
    const t = Date.parse(p[0]);
    porSemana.set(String(Math.floor(t / (7 * 86_400_000))), p);
  }
  return [...porSemana.values()];
}

/**
 * Corta la serie de un bono en el último salto de más de 55 % en un día: antes del salto los precios no son comparables con
 * los de hoy.
 */
function sinSaltos(serie: [string, number][]): [string, number][] {
  for (let i = serie.length - 1; i > 0; i--) {
    const r = serie[i]![1] / serie[i - 1]![1];
    if (r > 1.55 || r < 0.45) return serie.slice(i);
  }
  return serie;
}

async function historicoBono(ticker: string, desde: string): Promise<[string, number][]> {
  try {
    const h = await d912.historico("bonds", ticker);
    return semanal(sinSaltos(h.map((p) => [p.date, p.c])), desde);
  } catch {
    return [];
  }
}

/**
 * Los cierres de un CEDEAR o una acción en unidades de hoy, y sus divisiones. Con el precio de ahora al final: el día en
 * que un papel se divide, la historia todavía no lo tiene. Si ese precio no se entiende con la historia (uno viejo de un
 * papel que casi no opera), no se usa.
 *
 * Con `desde`, si data912 no llega hasta ahí (no tiene la mayoría de los CEDEARs, y la de Nvidia arranca en noviembre de
 * 2025) se completa con el mismo papel en BYMA según Yahoo, si coinciden, como en "¿Y si hubieras invertido?". Solo de un
 * papel con precio de hoy: por un ticker que no existe no se molesta a la segunda fuente.
 */
export async function cierresDeHoy(clase: "stocks" | "cedears", ticker: string, precioAhora?: number, desde?: string): Promise<CierresDeHoy> {
  const conocidas = divisionesConocidas(clase === "cedears" ? "cedear" : "accion", ticker);
  const propia = hastaAhora(await d912.historico(clase, ticker).then((h) => h.map((p) => ({ fecha: p.date, cierre: p.c }))).catch(() => []), conocidas, precioAhora);
  if (!desde || !precioAhora || (propia.serie.length > 1 && propia.serie[0]!.fecha <= desde)) return propia;
  const anios = (Date.now() - Date.parse(desde)) / (365.25 * 86_400_000);
  const velas = await yahoo.historicoBYMA(ticker, anios <= 2 ? "2y" : anios <= 5 ? "5y" : "10y").catch(() => []);
  const otra = hastaAhora(velas.map((v) => ({ fecha: v.fecha, cierre: v.cierre })), conocidas, precioAhora);
  if (masLarga(propia.serie, otra.serie) !== otra.serie) return propia;
  // Una división nueva puede verse en una sola de las dos (la otra ya la ajustó).
  const soloEnOtra = otra.divisiones.filter((v) => !propia.divisiones.some((x) => Math.abs(diasEntre(x.fecha, v.fecha)) <= 10));
  return { serie: otra.serie, divisiones: [...propia.divisiones, ...soloEnOtra].sort((a, b) => a.fecha.localeCompare(b.fecha)), ultima: propia.ultima ?? otra.ultima };
}

type CierresDeHoy = { serie: { fecha: string; cierre: number }[]; divisiones: Division[]; ultima: string | null };

function hastaAhora(cierres: { fecha: string; cierre: number }[], conocidas: Division[], precioAhora?: number): CierresDeHoy {
  const ultima = cierres.at(-1)?.fecha ?? null;
  const hoy = hoyAR();
  if (precioAhora && ultima && ultima < hoy) {
    const r = conDivisiones([...cierres, { fecha: hoy, cierre: precioAhora }], conocidas, DIVISIONES_AL);
    if (r.serie.length > 2) return { serie: r.serie.slice(0, -1), divisiones: r.divisiones, ultima };
  }
  return { ...conDivisiones(cierres, conocidas, DIVISIONES_AL), ultima };
}

/** La variación del día de un papel que se dividió en esa rueda: la fuente dice −90 % cuando pasó de 1 a 10. */
export function variacionSinDivision(variacion: number | null, divisiones: Division[], ultimaRueda: string | null): number | null {
  const v = divisiones.findLast((x) => ultimaRueda !== null && x.fecha >= ultimaRueda && x.fecha <= hoyAR());
  if (variacion === null || variacion <= -1 || !v) return variacion;
  const corregida = ((1 + variacion) * v.nuevas) / v.viejas;
  return Math.abs(Math.log(corregida)) < Math.abs(Math.log(1 + variacion)) ? corregida - 1 : variacion;
}

async function historicoBinance(simbolo: "BTC" | "ETH", desde: string): Promise<[string, number][]> {
  // Binance no da más de 1.000 por pedido (19 años de semanas).
  const semanas = Math.min(1000, Math.ceil((Date.now() - Date.parse(desde)) / (7 * 86_400_000)) + 4);
  try {
    const k = await traerJson(`${API_BINANCE}/klines?symbol=${simbolo}USDT&interval=1w&limit=${semanas}`, binanceSchema, { fuente: "Binance", revalidate: revalidar("historico"), timeoutMs: 8000 });
    return k.map((r) => [new Date(r[0]).toISOString().slice(0, 10), Number(r[4])]);
  } catch {
    return [];
  }
}

/**
 * El cierre de cada día con el dólar de ahora al final. Con el último cierre guardado, el total no coincidía con el dólar
 * de la barra de arriba y cambiaba solo cuando la fuente sumaba el cierre del día, con el mercado ya cerrado. Si el de
 * "ahora" quedó más de una rueda atrás de los cierres (la fuente está caída), valen los cierres.
 */
export function conDolarDeAhora(serie: [string, number][], ahora: { venta: number; asOf: string } | undefined): [string, number][] {
  if (!ahora) return serie;
  const dia = hoyAR(new Date(ahora.asOf));
  const ultimo = serie.at(-1)?.[0];
  if (ultimo && habilesEntre(dia, ultimo, NO_HABILES_RESPALDO.sinRueda) > 1) return serie;
  return [...serie.filter(([f]) => f < dia), [dia, ahora.venta]];
}

/** El MEP día por día. Si la fuente no contesta, el último que sirvió. */
const cargarMep = () =>
  conRespaldo("cartera:mep", [FUENTES.argentinadatos], async () => {
    const serie = (await ad.historicoDolar("bolsa")).filter((p) => Number.isFinite(p.venta) && p.venta > 0).map((p): [string, number] => [p.fecha, p.venta]);
    if (serie.length === 0) throw new Error("ArgentinaDatos no devolvió el MEP");
    return { data: serie, asOf: serie.at(-1)![0], status: "close" as const };
  });

/**
 * `anio`: el de la primera compra (ver `desdeCuando`). Falla si no hay dólar MEP: sin él no se puede sumar lo que está en
 * dólares con lo que está en pesos.
 */
export async function cargarPreciosCartera(ids: string[], anio?: number): Promise<PreciosCartera> {
  const desde = desdeCuando(anio);
  const unicos = [...new Set(ids)].slice(0, 60);
  const porTipo = (t: string) => unicos.filter((i) => i.startsWith(`${t}:`)).map((i) => i.slice(t.length + 1));
  const [cedears, stocks, bonos, notas, corp, cripto, mep, dolares, ipc, pf, pesos] = await Promise.all([
    porTipo("cedear").length ? d912.panel("arg_cedears").catch(() => []) : [],
    porTipo("accion").length ? d912.panel("arg_stocks").catch(() => []) : [],
    porTipo("bono").length || porTipo("lecap").length ? d912.panel("arg_bonds").catch(() => []) : [],
    porTipo("lecap").length ? d912.panel("arg_notes").catch(() => []) : [],
    porTipo("on").length ? d912.panel("arg_corp").catch(() => []) : [],
    porTipo("cripto").length ? cargarCripto() : null,
    cargarMep(),
    cargarCotizaciones(),
    ad.inflacionMensual().catch(() => []),
    // Ya normalizada: la fuente mezcla fracción y porcentaje (dividir todo por 100 dejaba días de 2024 en 0,3 %).
    ad.depositos30Dias().catch(() => []),
    cargarPesos(),
  ]);

  if (!mep.ok) throw new Error("Sin el dólar MEP no se puede valuar la cartera");
  const mepDiario = conDolarDeAhora(mep.data.filter(([f]) => f >= desde), dolares.ok ? dolares.data.find((x) => x.id === "mep") : undefined);

  const actuales: PreciosCartera["actuales"] = {};
  const historicos: PreciosCartera["historicos"] = {};
  const buscar = (panel: { symbol: string; c: number | null; pct_change: number | null }[], s: string) => panel.find((p) => p.symbol === s);
  const registrar = (id: string, p: { c: number | null; pct_change: number | null } | undefined) => {
    if (p?.c && p.c > 0) actuales[id] = { precio: p.c, variacion: p.pct_change !== null ? p.pct_change / 100 : null };
  };

  const tareas: Promise<void>[] = [];
  const divisiones: Record<string, Division[]> = {};
  const deAccion = async (id: string, clase: "cedears" | "stocks", ticker: string) => {
    const r = await cierresDeHoy(clase, ticker, actuales[id]?.precio, desde);
    historicos[id] = semanal(r.serie.map((p) => [p.fecha, p.cierre]), desde);
    if (!r.divisiones.length) return;
    divisiones[id] = r.divisiones;
    if (actuales[id]) actuales[id].variacion = variacionSinDivision(actuales[id].variacion, r.divisiones, r.ultima);
  };
  for (const t of porTipo("cedear")) {
    registrar(`cedear:${t}`, buscar(cedears, t));
    tareas.push(deAccion(`cedear:${t}`, "cedears", t));
  }
  for (const t of porTipo("accion")) {
    registrar(`accion:${t}`, buscar(stocks, t));
    tareas.push(deAccion(`accion:${t}`, "stocks", t));
  }
  for (const t of porTipo("bono")) {
    registrar(`bono:${t}`, buscar(bonos, `${t}D`));
    tareas.push(historicoBono(`${t}D`, desde).then((h) => void (historicos[`bono:${t}`] = h)));
  }
  for (const t of porTipo("on")) {
    registrar(`on:${t}`, buscar(corp, `${t}D`));
    tareas.push(historicoBono(`${t}D`, desde).then((h) => void (historicos[`on:${t}`] = h)));
  }
  for (const t of porTipo("lecap")) registrar(`lecap:${t}`, buscar(notas, t) ?? buscar(bonos, t));
  for (const t of porTipo("cripto")) {
    const c = cripto?.ok ? cripto.data.find((x) => x.simbolo === t) : null;
    if (t === "USDT" || t === "USDC") actuales[`cripto:${t}`] = { precio: 1, variacion: 0 };
    else if (c?.precioUsd) actuales[`cripto:${t}`] = { precio: c.precioUsd, variacion: null };
    if (t === "BTC" || t === "ETH") tareas.push(historicoBinance(t, desde).then((h) => void (historicos[`cripto:${t}`] = h)));
  }
  await Promise.all(tareas);

  const opciones = pesos.ok ? pesos.data.opciones : [];
  const { liquida, a30 } = mejoresDelDia(opciones);
  return {
    actuales,
    historicos,
    divisiones,
    mep: semanal(mepDiario, desde),
    mepDiario,
    ipc: ipc.filter((p) => p.fecha >= (desde < "2020-01-01" ? desde : "2020-01-01")).map((p) => [p.fecha, p.valor / 100]),
    pf30: semanal(pf.map((p) => [p.fecha, p.valor]), desde),
    mejores: { liquida, a30, lecaps: opciones.filter((o) => o.tipo === "lecap") },
    asOf: new Date().toISOString(),
  };
}
