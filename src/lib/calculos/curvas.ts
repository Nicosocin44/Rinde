/**
 * Curvas de rendimiento por plazo: corto, mediano y largo. Puro: recibe los puntos (plazo, tasa) y devuelve el
 * promedio de cada tramo y cuánto cambió contra otra foto (hace una semana). Las tasas son fracciones (0,27 = 27 %).
 */

export type PlazoCurva = {
  nombre: "Corto" | "Mediano" | "Largo";
  /** Desde (incluido) y hasta (excluido), en la unidad del eje X: días para las letras, años de duration para los bonos. */
  desde: number;
  hasta: number;
  /** Cómo se lee el límite: "hasta 90 días". */
  rotulo: string;
};

/** LECAPs y BONCAPs, por días al vencimiento. */
export const PLAZOS_LECAPS: PlazoCurva[] = [
  { nombre: "Corto", desde: 0, hasta: 90, rotulo: "hasta 90 días" },
  { nombre: "Mediano", desde: 90, hasta: 180, rotulo: "de 90 a 180 días" },
  { nombre: "Largo", desde: 180, hasta: Infinity, rotulo: "más de 180 días" },
];

/**
 * Bonos en dólares, por duration. Con los cortes en 3 y 5 años quedan los tramos que usa el mercado: 2029 y 2030 en el
 * corto, 2038 en el medio y 2035, 2041 y 2046 en el largo (el 2035 paga casi todo al final: su duration es la de un largo).
 */
export const PLAZOS_BONOS: PlazoCurva[] = [
  { nombre: "Corto", desde: 0, hasta: 3, rotulo: "duration hasta 3 años" },
  { nombre: "Mediano", desde: 3, hasta: 5, rotulo: "de 3 a 5 años" },
  { nombre: "Largo", desde: 5, hasta: Infinity, rotulo: "más de 5 años" },
];

export type PuntoPlazo = { id: string; x: number; y: number };

export type ResumenPlazo = {
  plazo: PlazoCurva;
  /** Promedio simple de las tasas del tramo; null si no hay ninguna. */
  promedio: number | null;
  cantidad: number;
  /**
   * Cuánto cambió el tramo contra la foto anterior, en fracción (0,01 = 1 punto): el promedio de hoy menos el de
   * entonces, con los MISMOS instrumentos (los que están en las dos fotos), para que una letra nueva no lo mueva.
   */
  cambio: number | null;
};

export function plazoDe(x: number, plazos: PlazoCurva[]): PlazoCurva | null {
  return plazos.find((p) => x >= p.desde && x < p.hasta) ?? null;
}

const promedio = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);

export function resumenPorPlazo(puntos: PuntoPlazo[], plazos: PlazoCurva[], anteriores?: ReadonlyMap<string, number>): ResumenPlazo[] {
  return plazos.map((plazo) => {
    const del = puntos.filter((p) => plazoDe(p.x, plazos) === plazo && Number.isFinite(p.y));
    const comparables = anteriores ? del.filter((p) => Number.isFinite(anteriores.get(p.id))) : [];
    const hoy = promedio(comparables.map((p) => p.y));
    const antes = promedio(comparables.map((p) => anteriores!.get(p.id)!));
    return {
      plazo,
      promedio: promedio(del.map((p) => p.y)),
      cantidad: del.length,
      cambio: hoy !== null && antes !== null ? hoy - antes : null,
    };
  });
}

/**
 * La foto para comparar "contra hace una semana": la última fecha guardada que tenga al menos `dias` días corridos
 * menos que `hoy` (fechas AAAA-MM-DD). Null si no hay ninguna (el historial empezó hace menos de una semana).
 */
export function fotoDeReferencia(fechas: Iterable<string>, hoy: string, dias = 7): string | null {
  const limite = new Date(`${hoy}T12:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() - dias);
  const tope = limite.toISOString().slice(0, 10);
  let mejor: string | null = null;
  for (const f of fechas) if (f <= tope && (mejor === null || f > mejor)) mejor = f;
  return mejor;
}
