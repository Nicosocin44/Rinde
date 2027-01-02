import { pais } from "@/config/countries/ar";
import { aUTC, esHabil, hoyAR, sumarDias } from "@/lib/calculos/fechas";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import type { EstadoDato } from "./types";

type ClaseCache = keyof typeof pais.cache;

/** ¿Está abierto el mercado local? Días con rueda, de 11 a 17 h (configurable en countries/ar.ts). */
export function mercadoAbierto(ahora: Date = new Date(), sinRueda: ReadonlySet<string> = NO_HABILES_RESPALDO.sinRueda): boolean {
  if (!esHabil(hoyAR(ahora), sinRueda)) return false;
  const horaLocal = (ahora.getUTCHours() + 24 + pais.utcOffset) % 24;
  return horaLocal >= pais.mercado.abre && horaLocal < pais.mercado.cierra;
}

/** Segundos de revalidación según el tipo de dato y si el mercado está abierto. */
export function revalidar(clase: ClaseCache, ahora: Date = new Date()): number {
  const [abierto, cerrado] = pais.cache[clase];
  return mercadoAbierto(ahora) ? abierto : cerrado;
}

/**
 * Estado de frescura de un dato "en vivo":
 *  - mercado abierto y dato de hace ≤ 15 min → live; más viejo → delayed
 *  - mercado cerrado y dato del último día hábil → close
 *  - más de un día hábil de atraso → stale
 */
export function estadoEnVivo(asOf: string, ahora: Date = new Date(), siempreAbierto = false): EstadoDato {
  const edadMin = (ahora.getTime() - new Date(asOf).getTime()) / 60_000;
  if (!Number.isFinite(edadMin)) return "stale";
  if (siempreAbierto || mercadoAbierto(ahora)) {
    if (edadMin <= pais.frescura.demoradoMin) return "live";
    if (edadMin <= 24 * 60) return "delayed";
    return "stale";
  }
  // Fuera de horario: vale el cierre del último día hábil (hasta ~4 días por fines de semana largos).
  if (edadMin <= pais.frescura.demoradoMin) return "live";
  return edadMin <= 4 * 24 * 60 ? "close" : "stale";
}

/**
 * De qué rueda son los precios de ahora: null si es la de hoy; si no, el último día hábil anterior (un feriado, un fin de
 * semana o antes de que abra). Que haya volumen no alcanza: después de la medianoche y hasta que limpia los datos, data912
 * sigue trayendo el volumen de la rueda de ayer.
 */
export function ruedaAnterior(conVolumen: boolean, ahora: Date, sinRueda: ReadonlySet<string>): string | null {
  const hoy = hoyAR(ahora);
  const hora = (ahora.getUTCHours() + 24 + pais.utcOffset) % 24;
  if (conVolumen && esHabil(hoy, sinRueda) && hora >= pais.mercado.abre) return null;
  let dia = sumarDias(hoy, -1);
  while (!esHabil(dia, sinRueda)) dia = sumarDias(dia, -1);
  return dia;
}

/** La hora en que cerró la rueda de un día. */
export const cierreDeRueda = (dia: string): string => new Date(aUTC(dia) + (pais.mercado.cierra - pais.utcOffset) * 3_600_000).toISOString();

/**
 * Hora y estado de un precio del mercado local cuya fuente le renueva la hora todos los días, haya rueda o no (DolarAPI le
 * pone la de hoy al MEP un feriado). Sin rueda todavía, lo que muestra es el cierre de la última, y así se dice.
 */
export function momentoDeMercado(asOf: string, ahora: Date, sinRueda: ReadonlySet<string>): { asOf: string; status: EstadoDato } {
  const dia = ruedaAnterior(true, ahora, sinRueda);
  if (!dia || hoyAR(new Date(asOf)) < dia) return { asOf, status: estadoEnVivo(asOf, ahora) };
  return { asOf: cierreDeRueda(dia), status: "close" };
}

/** Estado para datos diarios o periódicos (tasas, índices): close si están dentro de `maxDias`, si no stale. */
export function estadoPeriodico(asOf: string, maxDias: number, ahora: Date = new Date()): EstadoDato {
  const edadDias = (ahora.getTime() - new Date(asOf).getTime()) / 86_400_000;
  return edadDias <= maxDias ? "close" : "stale";
}

/** El peor estado de un conjunto (para envolver datos combinados). */
export function peorEstado(estados: EstadoDato[]): EstadoDato {
  const orden: EstadoDato[] = ["sample", "stale", "close", "delayed", "live"];
  for (const e of orden) if (estados.includes(e)) return e;
  return "live";
}
