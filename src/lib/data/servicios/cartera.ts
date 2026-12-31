import { z } from "zod";
import * as ad from "../adapters/argentinadatos";
import { API_BINANCE } from "../adapters/binance";
import * as d912 from "../adapters/data912";
import { conRespaldo } from "../cache";
import { traerJson } from "../http";
import { revalidar } from "../freshness";
import { habilesEntre, hoyAR } from "@/lib/calculos/fechas";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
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
  historicos: Record<string, [string, number][]>;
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
 * Corta la serie en el último salto de más de 55 % en un día (cambio de ratio de un CEDEAR o split no ajustado):
 * antes del salto los precios no son comparables con los de hoy.
 */
function sinSaltos(serie: [string, number][]): [string, number][] {
  for (let i = serie.length - 1; i > 0; i--) {
    const r = serie[i]![1] / serie[i - 1]![1];
    if (r > 1.55 || r < 0.45) return serie.slice(i);
  }
  return serie;
}

async function historico912(clase: "stocks" | "cedears" | "bonds", ticker: string, desde: string): Promise<[string, number][]> {
  try {
    const h = await d912.historico(clase, ticker);
    return semanal(sinSaltos(h.map((p) => [p.date, p.c])), desde);
  } catch {
    return [];
  }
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
  for (const t of porTipo("cedear")) {
    registrar(`cedear:${t}`, buscar(cedears, t));
    tareas.push(historico912("cedears", t, desde).then((h) => void (historicos[`cedear:${t}`] = h)));
  }
  for (const t of porTipo("accion")) {
    registrar(`accion:${t}`, buscar(stocks, t));
    tareas.push(historico912("stocks", t, desde).then((h) => void (historicos[`accion:${t}`] = h)));
  }
  for (const t of porTipo("bono")) {
    registrar(`bono:${t}`, buscar(bonos, `${t}D`));
    tareas.push(historico912("bonds", `${t}D`, desde).then((h) => void (historicos[`bono:${t}`] = h)));
  }
  for (const t of porTipo("on")) {
    registrar(`on:${t}`, buscar(corp, `${t}D`));
    tareas.push(historico912("bonds", `${t}D`, desde).then((h) => void (historicos[`on:${t}`] = h)));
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
    mep: semanal(mepDiario, desde),
    mepDiario,
    ipc: ipc.filter((p) => p.fecha >= (desde < "2020-01-01" ? desde : "2020-01-01")).map((p) => [p.fecha, p.valor / 100]),
    pf30: semanal(pf.map((p) => [p.fecha, p.valor]), desde),
    mejores: { liquida, a30, lecaps: opciones.filter((o) => o.tipo === "lecap") },
    asOf: new Date().toISOString(),
  };
}
