import { d, sumarDias, type FechaISO } from "@/lib/calculos";
import { lunesDe } from "@/lib/calendario/semana";

/**
 * Las cuentas del informe semanal Pro. Puro: sin IO, testeado en tests/informe.test.ts.
 * Las variaciones y los montos se calculan con decimal.js y se devuelven como número solo para mostrarlos.
 */

export type Punto = { fecha: FechaISO; valor: number };

/** La semana que resume un informe. `ref` es el día en que sale (el domingo) o en que se prueba. */
export type Periodo = {
  /** El domingo en que sale el informe: identifica la semana. */
  semana: FechaISO;
  /** Lunes de la semana que se resume. */
  lunes: FechaISO;
  /** Último día que puede tener datos: el día anterior a `ref`. */
  hasta: FechaISO;
  /** Lunes de la semana que viene (para "Lo que viene"). */
  proximoLunes: FechaISO;
};

export function periodoDe(ref: FechaISO): Periodo {
  const hasta = sumarDias(ref, -1);
  const lunes = lunesDe(hasta);
  return { semana: sumarDias(lunes, 6), lunes, hasta, proximoLunes: sumarDias(lunes, 7) };
}

/** Último punto en o antes de `fecha` (la serie va ordenada por fecha). */
export function puntoEn(serie: readonly Punto[], fecha: FechaISO): Punto | null {
  let r: Punto | null = null;
  for (const p of serie) {
    if (p.fecha.slice(0, 10) <= fecha) r = p;
    else break;
  }
  return r;
}

export type VariacionSemana = { base: Punto; fin: Punto; variacion: number };

/**
 * Cómo se movió una serie en la semana: el último dato de la semana contra el último cierre anterior al lunes.
 * null si no hay datos de la semana o del cierre anterior (por ejemplo, una fuente que dejó de publicar).
 */
export function variacionSemana(serie: readonly Punto[], periodo: Pick<Periodo, "lunes" | "hasta">): VariacionSemana | null {
  const ordenada = ordenar(serie);
  const fin = puntoEn(ordenada, periodo.hasta);
  const base = puntoEn(ordenada, sumarDias(periodo.lunes, -1));
  if (!fin || !base || fin.fecha.slice(0, 10) < periodo.lunes || base.valor <= 0) return null;
  return { base, fin, variacion: d(fin.valor).div(base.valor).minus(1).toNumber() };
}

/** Serie limpia: sin valores inválidos, con fecha corta, sin fechas repetidas (queda la última) y ordenada. */
export function ordenar(serie: readonly Punto[]): Punto[] {
  const porFecha = new Map<string, Punto>();
  for (const p of serie) if (Number.isFinite(p.valor) && p.valor > 0) porFecha.set(p.fecha.slice(0, 10), { fecha: p.fecha.slice(0, 10), valor: p.valor });
  return [...porFecha.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Los puntos de una serie entre dos fechas (inclusive). */
export function tramo(serie: readonly Punto[], desde: FechaISO, hasta: FechaISO): Punto[] {
  return ordenar(serie).filter((p) => p.fecha >= desde && p.fecha <= hasta);
}

/** Lo que rinde una tasa efectiva anual en `dias` corridos (fracción). */
export function rendimientoATasa(tea: number, dias: number): number {
  return d(1).plus(tea).pow(d(dias).div(365)).minus(1).toNumber();
}

/** La inflación de un mes llevada a `dias` corridos (fracción). */
export function inflacionEnDias(mensual: number, dias: number): number {
  return d(1).plus(mensual).pow(d(dias).div(30)).minus(1).toNumber();
}

/** Lo que gana un monto a una TNA en `dias` (interés simple, como el plazo fijo). */
export function ganancia(monto: number, tna: number, dias = 30): number {
  return d(monto).mul(tna).mul(dias).div(365).toDecimalPlaces(0).toNumber();
}

/** Dos variaciones seguidas: (1 + a) × (1 + b) − 1. */
export function combinar(a: number, b: number): number {
  return d(1).plus(a).mul(d(1).plus(b)).minus(1).toNumber();
}

/** Diferencia relativa: cuánto le ganó `a` a `b` (fracción). */
export function contra(a: number, b: number): number {
  return d(1).plus(a).div(d(1).plus(b)).minus(1).toNumber();
}

// ───────────────────────── ¿Dónde rindió más? ─────────────────────────

export type FilaRanking = {
  id: string;
  nombre: string;
  detalle?: string;
  variacion: number;
  /** La inflación es la referencia: va marcada y no compite. */
  referencia?: boolean;
};

export type BarraRanking = FilaRanking & { eje: number; desde: number; ancho: number };

/** Ordena de mayor a menor y calcula la barra de cada fila (en % del ancho), con el cero en el mismo lugar para todas. */
export function barrasRanking(filas: readonly FilaRanking[]): BarraRanking[] {
  const ordenadas = [...filas].filter((f) => Number.isFinite(f.variacion)).sort((a, b) => b.variacion - a.variacion);
  const min = Math.min(0, ...ordenadas.map((f) => f.variacion));
  const max = Math.max(0, ...ordenadas.map((f) => f.variacion));
  const rango = max - min || 1;
  const eje = min < 0 ? (-min / rango) * 100 : 0;
  return ordenadas.map((f) => {
    const ancho = Math.max((Math.abs(f.variacion) / rango) * 100, 0.6);
    return { ...f, eje, desde: f.variacion >= 0 ? eje : eje - ancho, ancho };
  });
}

// ───────────────────────── Tu cartera ─────────────────────────

export type PosicionSemana = {
  nombre: string;
  valorArs: number;
  /** Variación de la semana en pesos. null si no hay precio de antes (se toma como sin cambios para el total). */
  variacion: number | null;
};

export type ResumenCartera = {
  total: number;
  variacion: number;
  posiciones: PosicionSemana[];
};

/**
 * La semana de la cartera con las tenencias de hoy: lo que valía cada posición el viernes anterior, según cuánto se
 * movió su precio. No cuenta compras ni ventas de la semana (las trata como si hubieran estado desde antes).
 */
export function resumenCartera(posiciones: readonly PosicionSemana[]): ResumenCartera | null {
  const validas = posiciones.filter((p) => Number.isFinite(p.valorArs) && p.valorArs > 0);
  if (validas.length === 0) return null;
  const total = validas.reduce((s, p) => s.plus(p.valorArs), d(0));
  const antes = validas.reduce((s, p) => s.plus(d(p.valorArs).div(d(1).plus(p.variacion ?? 0))), d(0));
  return {
    total: total.toDecimalPlaces(0).toNumber(),
    variacion: antes.gt(0) ? total.div(antes).minus(1).toNumber() : 0,
    posiciones: [...validas].sort((a, b) => b.valorArs - a.valorArs),
  };
}
