import { pais } from "@/config/countries/ar";
import { bonoPorTicker, BONOS_USD } from "@data/ar/bonos-usd";
import { NOMBRES_CEDEARS } from "@data/ar/cedears-nombres";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { fotoDeReferencia } from "@/lib/calculos/curvas";
import { resolverProveedor } from "@data/ar/proveedores";
import { especiesEnDolares } from "@/lib/activos/especies";
import { cronograma, d, esHabil, fechaLiquidacion, hoyAR, metricasBono, spread, sumarDias } from "@/lib/calculos";
import * as binance from "../adapters/binance";
import * as criptoya from "../adapters/criptoya";
import * as d912 from "../adapters/data912";
import * as yahoo from "../adapters/yahoo";
import * as wikidata from "../adapters/wikidata";
import { conRespaldo } from "../cache";
import { estadoEnVivo, mercadoAbierto } from "../freshness";
import { FUENTES, type Accion, type BonoUsd, type Cedear, type Cripto, type Excluido, type IndiceEEUU, type ObligacionNegociable } from "../types";
import { enBanda, mediana } from "../validacion";
import { cargarDiasNoHabiles } from "./feriados";
import type { z } from "zod";
import type { d912MepSchema, d912PanelSchema } from "../schemas";

type Panel = z.infer<typeof d912PanelSchema>;

const estadoData912 = (): "delayed" | "close" => (mercadoAbierto() ? "delayed" : "close");

/** ¿Hubo rueda hoy? Un feriado, un fin de semana o antes de que abra, data912 trae todo con volumen 0. */
const huboRueda = (panel: Panel) => panel.some((p) => (p.v ?? 0) > 0);

/** Hora y estado de los precios de un panel de data912 (los usan las opciones y las fichas): ver `momentoData912`. */
export const momentoDelPanel = (panel: Panel) => momentoData912(huboRueda(panel));

/**
 * De qué rueda son los precios de data912: null si es la de hoy; si no, el último día hábil anterior. Que haya volumen no
 * alcanza: después de la medianoche y hasta que limpia los datos, data912 sigue trayendo el volumen de la rueda de ayer.
 */
export function ruedaAnterior(conVolumen: boolean, ahora: Date, sinRueda: ReadonlySet<string>): string | null {
  const hoy = hoyAR(ahora);
  const hora = (ahora.getUTCHours() + 24 + pais.utcOffset) % 24;
  if (conVolumen && esHabil(hoy, sinRueda) && hora >= pais.mercado.abre) return null;
  let dia = sumarDias(hoy, -1);
  while (!esHabil(dia, sinRueda)) dia = sumarDias(dia, -1);
  return dia;
}

/**
 * Hora y estado de los precios de data912. Si hoy no hubo rueda, lo que muestra es el cierre del último día hábil
 * (no el de hoy): un feriado decía "Cierre del 23 nov" con los precios del viernes 20.
 */
async function momentoData912(rueda: boolean): Promise<{ asOf: string; status: "delayed" | "close" }> {
  const { sinRueda } = await cargarDiasNoHabiles();
  const dia = ruedaAnterior(rueda, new Date(), sinRueda);
  if (!dia) return { asOf: new Date().toISOString(), status: estadoData912() };
  return { asOf: new Date(`${dia}T17:00:00-03:00`).toISOString(), status: "close" };
}
const precio = (p: Panel[number] | undefined) => (p && p.c && p.c > 0 ? p.c : null);

// ───────────────────────── Bonos soberanos ─────────────────────────

/**
 * TIR, duration y paridad de los soberanos USD. Precio: especie D (dólar MEP), por 100 VN original.
 * BYMA cotiza los bonos con el cupón corrido incluido (precio sucio), así que lo usamos tal cual.
 */
export function normalizarBonos(panel: Panel, liquidacion: string): { bonos: BonoUsd[]; excluidos: Excluido[] } {
  const porSimbolo = new Map(panel.map((p) => [p.symbol, p]));
  const bonos: BonoUsd[] = [];
  const excluidos: Excluido[] = [];
  for (const def of BONOS_USD) {
    const d = porSimbolo.get(`${def.ticker}D`);
    const ars = porSimbolo.get(def.ticker);
    const precioUsd = precio(d);
    if (!precioUsd) {
      excluidos.push({ id: def.ticker, reason: "Sin precio en dólares" });
      continue;
    }
    const m = metricasBono(def, precioUsd, liquidacion);
    if (!m || !enBanda(m.tir.toNumber(), pais.bandas.tirBonoUsd)) {
      excluidos.push({ id: def.ticker, reason: "TIR fuera del rango plausible" });
      continue;
    }
    const flujo = m.proximoPago;
    const cupon = cronograma(def).find((f) => f.fecha === flujo?.fecha);
    const residual = m.residual.toNumber();
    bonos.push({
      ticker: def.ticker,
      nombre: def.nombre,
      ley: def.ley,
      vencimiento: def.vencimiento,
      precioUsd,
      precioArs: precio(ars),
      variacion: d?.pct_change !== null && d?.pct_change !== undefined ? d.pct_change / 100 : null,
      tir: m.tir.toNumber(),
      duration: m.duration.toNumber(),
      paridad: m.paridad.toNumber(),
      cuponActual: cupon && residual > 0 ? (cupon.cupon.toNumber() * def.frecuencia) / cupon.residualAntes.toNumber() : 0,
      residual,
      proximoPago: flujo ? { fecha: flujo.fecha, monto: flujo.cupon.plus(flujo.amortizacion).toNumber() } : null,
      volumen: d?.v ?? 0,
    });
  }
  return { bonos: bonos.sort((a, b) => a.duration - b.duration), excluidos };
}

export function normalizarOns(panel: Panel): ObligacionNegociable[] {
  // Las ONs en dólares MEP terminan en D. Nos quedamos con las que operaron hoy.
  const porSimbolo = new Map(panel.map((p) => [p.symbol, p]));
  return panel
    .filter((p) => p.symbol.endsWith("D") && (p.v ?? 0) > 0 && precio(p))
    .map((p) => {
      const base = p.symbol.slice(0, -1);
      const ars = porSimbolo.get(`${base}O`) ?? porSimbolo.get(base);
      return {
        ticker: base,
        emisor: null,
        precioUsd: precio(p),
        precioArs: precio(ars),
        variacion: p.pct_change !== null ? p.pct_change / 100 : null,
        volumen: p.v ?? 0,
        operaciones: p.q_op ?? 0,
      };
    })
    .filter((o) => o.precioUsd !== null && o.precioUsd > 20 && o.precioUsd < 200)
    .sort((a, b) => b.volumen - a.volumen);
}

export async function cargarBonos() {
  return conRespaldo<{ bonos: BonoUsd[]; ons: ObligacionNegociable[]; liquidacion: string }>("bonos", [FUENTES.data912], async () => {
    const { sinLiquidacion } = await cargarDiasNoHabiles();
    const liquidacion = fechaLiquidacion(hoyAR(), "24hs", sinLiquidacion);
    const [bonos, corp] = await Promise.all([d912.panel("arg_bonds"), d912.panel("arg_corp").catch(() => [] as Panel)]);
    const { bonos: lista, excluidos } = normalizarBonos(bonos, liquidacion);
    if (lista.length === 0) throw new Error("Sin bonos válidos");
    return { data: { bonos: lista, ons: normalizarOns(corp).slice(0, 60), liquidacion }, ...(await momentoData912(huboRueda(bonos))), excluded: excluidos };
  });
}

export type BonoAnterior = { ticker: string; ley: BonoUsd["ley"]; duration: number; tir: number };

/**
 * Los bonos de hace una semana, para el cambio semanal de cada tramo: el cierre de cada especie en dólares (D) de la última rueda con
 * 7 días o más (data912, cierres diarios), con su TIR y duration calculadas con la liquidación de ese día, igual que hoy.
 * Null si no hay historial suficiente. Un bono sin cierre ese día queda afuera.
 */
export async function cargarBonosAnterior(hoy = hoyAR()): Promise<{ fecha: string; bonos: BonoAnterior[] } | null> {
  const series = (await Promise.allSettled(BONOS_USD.map((def) => d912.historico("bonds", `${def.ticker}D`)))).map((s) => (s.status === "fulfilled" ? s.value : null));
  const fecha = fotoDeReferencia(new Set(series.flatMap((s) => s?.map((p) => p.date) ?? [])), hoy);
  if (!fecha) return null;
  const liquidacion = fechaLiquidacion(fecha, "24hs", (await cargarDiasNoHabiles()).sinLiquidacion);
  const bonos = BONOS_USD.flatMap((def, i): BonoAnterior[] => {
    const cierre = series[i]?.find((p) => p.date === fecha)?.c;
    const m = cierre ? metricasBono(def, cierre, liquidacion) : null;
    if (!m || !enBanda(m.tir.toNumber(), pais.bandas.tirBonoUsd)) return [];
    return [{ ticker: def.ticker, ley: def.ley, duration: m.duration.toNumber(), tir: m.tir.toNumber() }];
  });
  return bonos.length >= 3 ? { fecha, bonos } : null;
}

export { bonoPorTicker };

// ───────────────────────── CEDEARs y acciones ─────────────────────────

type Mep = z.infer<typeof d912MepSchema>;

export function normalizarCedears(panel: Panel, mep: Mep, ccl: Map<string, number>): Cedear[] {
  const mepPorTicker = new Map(mep.filter((m) => m.panel === "cedear").map((m) => [m.ticker, m]));
  const enDolares = especiesEnDolares(panel);
  const rueda = huboRueda(panel);
  return panel
    // Con rueda, los que operaron hoy. Sin rueda (feriado, fin de semana), el último cierre de los conocidos y de los que
    // tienen especie en dólares: si no, la tabla quedaba vacía (y sin filtro entran cientos que nunca operan).
    .filter((p) => precio(p) && (rueda ? (p.v ?? 0) > 0 : p.symbol in CEDEARS || mepPorTicker.has(p.symbol)) && !enDolares.has(p.symbol))
    .map((p) => {
      const m = mepPorTicker.get(p.symbol);
      const meta = CEDEARS[p.symbol];
      const usd = m?.usd_bid && m.usd_ask ? (m.usd_bid + m.usd_ask) / 2 : null;
      return {
        ticker: p.symbol,
        nombre: meta?.nombre ?? NOMBRES_CEDEARS[p.symbol] ?? null,
        sector: meta?.sector ?? null,
        precioArs: precio(p)!,
        precioUsd: usd,
        variacion: p.pct_change !== null ? p.pct_change / 100 : null,
        mepImplicito: m?.mark ?? null,
        cclImplicito: ccl.get(p.symbol) ?? null,
        volumenArs: (p.v ?? 0) * (precio(p) ?? 0),
      };
    })
    .sort((a, b) => b.volumenArs - a.volumenArs);
}

export function normalizarAcciones(panel: Panel): Accion[] {
  const enDolares = especiesEnDolares(panel);
  return panel
    .filter((p) => precio(p) && !enDolares.has(p.symbol))
    .map((p) => ({
      ticker: p.symbol,
      nombre: PANEL_LIDER[p.symbol] ?? ACCIONES_GENERAL[p.symbol] ?? null,
      panel: PANEL_LIDER[p.symbol] ? ("líder" as const) : ("general" as const),
      precio: precio(p)!,
      variacion: p.pct_change !== null ? p.pct_change / 100 : null,
      volumen: (p.v ?? 0) * (precio(p) ?? 0),
    }))
    .sort((a, b) => (a.panel === b.panel ? b.volumen - a.volumen : a.panel === "líder" ? -1 : 1));
}

/** Los índices de EE.UU. y el CEDEAR del ETF que replica a cada uno. */
export const INDICES_EEUU = [
  { nombre: "S&P 500", ticker: "SPY" },
  { nombre: "Nasdaq 100", ticker: "QQQ" },
  { nombre: "Dow Jones", ticker: "DIA" },
] as const;

/**
 * Cómo vienen hoy los índices de EE.UU., medidos por el CEDEAR de su ETF. La variación en dólares sale de la especie
 * D (dólar MEP): es la que se parece a la del índice. La de pesos suma, además, lo que se movió el dólar.
 */
/**
 * Recorrido del día de cada ETF de "Wall Street hoy" en Nueva York (Yahoo, cada 5 minutos), para el minigráfico de la
 * tarjeta. Si Yahoo no responde, la tarjeta se muestra igual, sin gráfico.
 */
export async function cargarRecorridosEEUU(): Promise<Record<string, yahoo.RecorridoDelDia>> {
  const resultados = await Promise.allSettled(INDICES_EEUU.map((i) => yahoo.recorridoDelDia(i.ticker)));
  const salida: Record<string, yahoo.RecorridoDelDia> = {};
  resultados.forEach((r, k) => {
    if (r.status === "fulfilled" && r.value) salida[INDICES_EEUU[k]!.ticker] = r.value;
  });
  return salida;
}

/**
 * El Merval de hoy: el MSCI Merval (desde el 19/10/2026 lo calcula MSCI, con base 100.000 al 16/10/2026), en pesos y
 * en dólares, de Yahoo. null si no responde: la tarjeta no se muestra y la tabla sigue igual.
 */
export async function cargarMerval(): Promise<Merval | null> {
  const rueda = { abre: pais.mercado.abre, cierra: pais.mercado.cierra + 0.1, utcOffset: pais.utcOffset };
  const [ars, usd] = await Promise.all([yahoo.ruedaIndiceAr("^768692-ARS-STRD", rueda).catch(() => null), yahoo.ruedaIndiceAr("^768692-USD-STRD", rueda).catch(() => null)]);
  if (!ars) return null;
  return { puntos: ars.ultimo, variacion: ars.variacion, variacionUsd: usd?.variacion ?? null, recorrido: { previo: ars.previo, puntos: ars.puntos }, hora: ars.hora };
}

export type Merval = { puntos: number; variacion: number; variacionUsd: number | null; recorrido: yahoo.RecorridoDelDia; hora: string };

export function indicesEEUU(panel: Panel): IndiceEEUU[] {
  const porSimbolo = new Map(panel.map((p) => [p.symbol, p]));
  const pct = (p: Panel[number] | undefined) => (p && precio(p) && typeof p.pct_change === "number" ? d(p.pct_change).div(100).toNumber() : null);
  return INDICES_EEUU.flatMap(({ nombre, ticker }) => {
    const ars = porSimbolo.get(ticker);
    const precioArs = precio(ars);
    if (!precioArs) return [];
    return [{ nombre, ticker, precioArs, variacionArs: pct(ars), variacionUsd: pct(porSimbolo.get(`${ticker}D`)) }];
  });
}

/**
 * Nombres de los tickers que no están en nuestras listas curadas (por ejemplo NBIS → Nebius Group), desde Wikidata.
 * Se piden todos los símbolos del panel (no solo los que operaron hoy) para que la consulta sea siempre la misma y quede
 * cacheada una semana. Si Wikidata no responde, quedan sin nombre y se muestra el ticker, como antes.
 */
async function nombresFaltantes(panel: Panel, conocidos: Record<string, unknown>, bolsas: Parameters<typeof wikidata.nombres>[1]): Promise<Record<string, string>> {
  const enDolares = especiesEnDolares(panel);
  const faltan = [...new Set(panel.map((p) => p.symbol))].filter((t) => !enDolares.has(t) && !(t in conocidos));
  try {
    return await wikidata.nombres(faltan, bolsas);
  } catch {
    return {};
  }
}

/**
 * Todos los CEDEARs que lista BYMA (data912), hayan operado hoy o no: para saber si una acción de EE.UU. se puede comprar
 * acá (las carteras de /mercados/inversores). Sin las especies en dólares o cable.
 */
export async function cargarTickersCedear(): Promise<Set<string>> {
  const panel = await d912.panel("arg_cedears").catch(() => [] as Panel);
  const enDolares = especiesEnDolares(panel);
  return new Set(panel.map((p) => p.symbol).filter((t) => !enDolares.has(t)));
}

/** El ticker en pesos: si es una especie en dólares, el del activo (AAPLD → AAPL, GOGLD → GOOGL). Si no, el mismo. */
export async function cargarTickerEnPesos(ticker: string): Promise<string> {
  if (!/[DC]$/.test(ticker)) return ticker;
  const paneles = await Promise.all([d912.panel("arg_cedears").catch(() => [] as Panel), d912.panel("arg_stocks").catch(() => [] as Panel)]);
  return paneles.map((p) => especiesEnDolares(p).get(ticker)).find(Boolean) ?? ticker;
}

export async function cargarMercados() {
  return conRespaldo<{ cedears: Cedear[]; acciones: Accion[]; mepPromedio: number | null; indices: IndiceEEUU[] }>("mercados", [FUENTES.data912], async () => {
    const [cedears, mep, ccl, acciones] = await Promise.all([
      d912.panel("arg_cedears"),
      d912.mepImplicitos().catch(() => [] as Mep),
      d912.cclImplicitos().catch(() => []),
      d912.panel("arg_stocks"),
    ]);
    const cclMapa = new Map(ccl.filter((c) => c.CCL_mark && c.CCL_mark > 0).map((c) => [c.ticker_ar, c.CCL_mark!]));
    const [nombresCedears, nombresAcciones] = await Promise.all([
      nombresFaltantes(cedears, { ...CEDEARS, ...NOMBRES_CEDEARS }, ["Q13677", "Q82059"]),
      nombresFaltantes(acciones, { ...PANEL_LIDER, ...ACCIONES_GENERAL }, ["Q891560"]),
    ]);
    const lista = normalizarCedears(cedears, mep, cclMapa).map((c) => ({ ...c, nombre: c.nombre ?? nombresCedears[c.ticker] ?? null }));
    const meps = lista.slice(0, 30).map((c) => c.mepImplicito).filter((x): x is number => x !== null && x > 0);
    return {
      data: { cedears: lista, acciones: normalizarAcciones(acciones).map((a) => ({ ...a, nombre: a.nombre ?? nombresAcciones[a.ticker] ?? null })), mepPromedio: meps.length ? mediana(meps) : null, indices: indicesEEUU(cedears) },
      ...(await momentoData912(huboRueda(cedears) || huboRueda(acciones))),
    };
  });
}

// ───────────────────────── Cripto ─────────────────────────

const CRIPTOS = [
  { simbolo: "BTC", nombre: "Bitcoin", id: "btc" },
  { simbolo: "ETH", nombre: "Ether", id: "eth" },
  { simbolo: "USDT", nombre: "Tether (USDT)", id: "usdt" },
  { simbolo: "USDC", nombre: "USD Coin (USDC)", id: "usdc" },
] as const;

export async function cargarCripto() {
  return conRespaldo<Cripto[]>("cripto", [FUENTES.criptoya], async () => {
    const ahora = Date.now() / 1000;
    const todas = await Promise.all(
      CRIPTOS.map(async (c) => {
        // En dólares, BTC y ETH al precio de Binance (como la ficha); los exchanges locales en dólares quedan de respaldo.
        const principal = c.id === "btc" || c.id === "eth";
        const [ars, usd, global] = await Promise.all([
          criptoya.exchanges(c.id, "ars"),
          principal ? criptoya.exchanges(c.id, "usd").catch(() => null) : null,
          principal ? binance.precioActual(c.simbolo as "BTC" | "ETH").catch(() => null) : null,
        ]);
        const exchanges = Object.entries(ars)
          .filter(([id, p]) => p.totalAsk > 0 && p.totalBid > 0 && ahora - p.time < pais.frescura.criptoMaxMin * 60 && !id.endsWith("p2p"))
          .map(([id, p]) => ({ id, nombre: resolverProveedor(id).nombre, compras: p.totalAsk, vendes: p.totalBid, spread: spread(p.totalAsk, p.totalBid).toNumber(), asOf: new Date(p.time * 1000).toISOString() }));
        const med = mediana(exchanges.map((e) => e.compras));
        const sanos = exchanges.filter((e) => Math.abs(e.compras / med - 1) < 0.1).sort((a, b) => a.compras - b.compras);
        const usdMed = usd ? mediana(Object.values(usd).filter((p) => p.ask > 0 && ahora - p.time < 7200).map((p) => (p.ask + p.bid) / 2)) : null;
        return {
          simbolo: c.simbolo,
          nombre: c.nombre,
          precioArs: mediana(sanos.map((e) => (e.compras + e.vendes) / 2)),
          precioUsd: global ? global.precio : usdMed && Number.isFinite(usdMed) ? usdMed : c.id === "usdt" || c.id === "usdc" ? 1 : null,
          exchanges: sanos,
        } satisfies Cripto;
      }),
    );
    // Sin ningún exchange con un precio reciente no hay precio: la que no tiene no va, y si no queda ninguna es una falla
    // (se muestra lo último que sirvió, con su hora). La hora es la del precio más nuevo, no la del momento en que se lee.
    const resultados = todas.filter((c) => c.exchanges.length > 0);
    const asOf = resultados.flatMap((c) => c.exchanges.map((e) => e.asOf)).sort().at(-1);
    if (!asOf) throw new Error("ningún exchange tiene un precio reciente");
    return { data: resultados, asOf, status: estadoEnVivo(asOf, new Date(), true) };
  });
}
