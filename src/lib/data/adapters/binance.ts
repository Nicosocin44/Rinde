import { z } from "zod";
import { revalidar } from "../freshness";
import { traerJson } from "../http";

/**
 * Dominio de Binance solo para datos de mercado públicos: mismas respuestas que api.binance.com. Ese otro le
 * contesta 451 (bloqueado) a los servidores de EE.UU., donde corre el sitio en Vercel: en producción no llegaba
 * ningún dato de Binance (ficha de BTC y ETH sin gráfico ni rendimiento). Verificado el 29/11/2026.
 */
export const API_BINANCE = "https://data-api.binance.vision/api/v3";

/**
 * Binance: velas diarias de BTC y ETH contra USDT (sin autenticación). Verificado el 18/11/2026.
 * Cada vela: [apertura (ms), open, high, low, close, volumen, …]. Hasta 1000 días por pedido (~2 años y 9 meses).
 */
const velasSchema = z.array(z.tuple([z.number(), z.string(), z.string(), z.string(), z.string(), z.string()]).rest(z.unknown()));

type VelaDiaria = { fecha: string; apertura: number; maximo: number; minimo: number; cierre: number; volumen: number };

/** Los últimos 1000 días o, con `hasta` (ms), los 1000 días que terminan ahí. */
export async function velasDiarias(simbolo: "BTC" | "ETH", hasta?: number): Promise<VelaDiaria[]> {
  const k = await traerJson(`${API_BINANCE}/klines?symbol=${simbolo}USDT&interval=1d&limit=${POR_PEDIDO}${hasta ? `&endTime=${hasta}` : ""}`, velasSchema, {
    fuente: "binance",
    // Los tramos viejos ya no cambian: caché larga. El último se mueve todo el día.
    revalidate: revalidar(hasta ? "historico" : "mercado"),
    timeoutMs: 8000,
  });
  return k.map((r) => ({ fecha: new Date(r[0]).toISOString().slice(0, 10), apertura: Number(r[1]), maximo: Number(r[2]), minimo: Number(r[3]), cierre: Number(r[4]), volumen: Number(r[5]) }));
}

const POR_PEDIDO = 1000;
const DIA_MS = 86_400_000;
/** Binance empezó a operar BTC y ETH contra USDT el 17/08/2017: antes no hay velas. */
const INICIO_BINANCE = Date.UTC(2017, 7, 17);
/** Cada tramo pisa unos días del siguiente: si uno quedó en caché de ayer, no queda un hueco entre los dos. */
const PASO_DIAS = POR_PEDIDO - 10;

/**
 * Dónde termina cada pedido para cubrir toda la historia: null es el último tramo (hasta hoy) y los demás, el fin (ms)
 * de cada tramo anterior. Las fechas caen a medianoche UTC menos 1 ms, así la dirección del pedido es la misma todo el día.
 */
export function finesDeTramos(ahora: number): (number | null)[] {
  const hoy = Math.floor(ahora / DIA_MS) * DIA_MS;
  const tramos = Math.ceil((hoy - INICIO_BINANCE) / DIA_MS / PASO_DIAS);
  return Array.from({ length: Math.max(1, tramos) }, (_, i) => (i === 0 ? null : hoy - i * PASO_DIAS * DIA_MS - 1));
}

/**
 * Une los tramos (del más nuevo al más viejo) en una serie ordenada, sin días repetidos. Si un tramo falló (null), corta
 * ahí: mejor una historia más corta que una con un agujero en el medio.
 */
export function unirTramos<V extends { fecha: string }>(tramos: (V[] | null)[]): V[] {
  const porFecha = new Map<string, V>();
  for (const t of tramos) {
    if (!t) break;
    for (const v of t) if (!porFecha.has(v.fecha)) porFecha.set(v.fecha, v);
  }
  return [...porFecha.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Toda la historia diaria de BTC o ETH en dólares (desde agosto de 2017), en tramos de 1000 días pedidos en paralelo. */
export async function historiaDiaria(simbolo: "BTC" | "ETH"): Promise<VelaDiaria[]> {
  const fines = finesDeTramos(Date.now());
  const tramos = await Promise.all(fines.map((fin) => (fin === null ? velasDiarias(simbolo) : velasDiarias(simbolo, fin).catch(() => null))));
  return unirTramos(tramos);
}

/** Pares con recorrido del día: BTC y ETH en dólares, y USDT y USDC en pesos. Verificado el 18/11/2026 (USDC, el 29/11/2026). */
export type ParIntradia = "BTCUSDT" | "ETHUSDT" | "USDTARS" | "USDCARS";

/**
 * Recorrido de las últimas 24 horas en velas de 5 minutos (288). `fecha` es fecha y hora ISO (UTC).
 * Caché de un minuto: es un dato que se mueve todo el tiempo.
 */
export async function velasDelDia(par: ParIntradia) {
  const k = await traerJson(`${API_BINANCE}/klines?symbol=${par}&interval=5m&limit=288`, velasSchema, {
    fuente: "binance",
    revalidate: 60,
    timeoutMs: 8000,
  });
  return k.map((r) => ({ fecha: new Date(r[0]).toISOString(), apertura: Number(r[1]), maximo: Number(r[2]), minimo: Number(r[3]), cierre: Number(r[4]), volumen: Number(r[5]) }));
}

const tickerSchema = z.object({ lastPrice: z.string(), priceChangePercent: z.string() });

/**
 * Precio de este momento en dólares (contra USDT) y variación de las últimas 24 h. Es el precio de BTC y ETH en dólares
 * de todo el sitio (el de los exchanges locales trae sobreprecio). Verificado el 22/11/2026. Caché de 15 segundos.
 */
export async function precioActual(simbolo: "BTC" | "ETH"): Promise<{ precio: number; variacion24h: number }> {
  return ticker24h(`${simbolo}USDT`);
}

/** Precio y variación de 24 h de un par (BTCUSDT, USDTARS, USDCARS…). Verificado el 22/11/2026. Caché de 15 segundos. */
export async function ticker24h(par: "BTCUSDT" | "ETHUSDT" | "USDTARS" | "USDCARS"): Promise<{ precio: number; variacion24h: number }> {
  const t = await traerJson(`${API_BINANCE}/ticker/24hr?symbol=${par}`, tickerSchema, { fuente: "binance", revalidate: 15, timeoutMs: 6000 });
  const precio = Number(t.lastPrice);
  const variacion24h = Number(t.priceChangePercent) / 100;
  if (!(precio > 0) || !Number.isFinite(variacion24h)) throw new Error(`Binance: dato inválido de ${par}`);
  return { precio, variacion24h };
}
