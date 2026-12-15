import { LECAPS, PATRON_LECAP, tipoPorTicker } from "@data/ar/lecaps";

/**
 * Las LECAPs y BONCAPs que ya vencieron. Las fuentes de precios las borran el día que vencen, así que la fecha sale de
 * nuestra tabla (data/ar/lecaps.ts) o, si la letra no está ahí, del código: S30N6 = 30 de noviembre de 2026.
 */

/** La letra del mes en los códigos del Tesoro: mayo es Y, junio J y julio L. */
const MESES_TICKER: Record<string, number> = { E: 1, F: 2, M: 3, A: 4, Y: 5, J: 6, L: 7, G: 8, S: 9, O: 10, N: 11, D: 12 };

/**
 * El vencimiento que dice el código, o null si no es una fecha posible (S99X7). El código trae solo el último dígito del
 * año: se toma el año más cercano a hoy (hasta 5 para atrás o 4 para adelante).
 */
export function vencimientoDelTicker(ticker: string, hoy: string): string | null {
  if (!PATRON_LECAP.test(ticker)) return null;
  const dia = Number(ticker.slice(1, 3));
  const mes = MESES_TICKER[ticker[3]!];
  if (!mes) return null;
  const desde = Number(hoy.slice(0, 4)) - 5;
  const anio = desde + ((((Number(ticker[4]) - desde) % 10) + 10) % 10);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  if (fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia) return null;
  return fecha.toISOString().slice(0, 10);
}

export type LetraVencida = {
  ticker: string;
  tipo: "LECAP" | "BONCAP";
  vencimiento: string;
  /** Lo que pagó por cada 100 de valor nominal. null = la letra no está en nuestra tabla: solo sabemos lo que dice el código. */
  vf: number | null;
  vfEstimado: boolean;
};

/** La letra, si vence hoy o ya venció; null si está vigente (o si el código no es de una letra). Mismo corte que el mapa del sitio. */
export function letraVencida(ticker: string, hoy: string): LetraVencida | null {
  const conocida = LECAPS.find((l) => l.ticker === ticker);
  const vencimiento = conocida?.vencimiento ?? vencimientoDelTicker(ticker, hoy);
  if (!vencimiento || vencimiento > hoy) return null;
  return { ticker, tipo: conocida?.tipo ?? tipoPorTicker(ticker), vencimiento, vf: conocida?.vf ?? null, vfEstimado: conocida?.vfEstimado ?? true };
}
