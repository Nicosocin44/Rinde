import type { FotoTasas } from "@data/historico/tasas/tipos";
import { d } from "@/lib/calculos";

/**
 * Historial de tasas que guardamos cada día hábil (scripts/guardar-tasas.mjs): series por banco o por cuenta y cuánto
 * cambiaron desde que empezamos. Puro: recibe el historial y devuelve números.
 */

export type PuntoTasa = { fecha: string; tna: number };

/** Serie de una tasa a lo largo de los días guardados (se saltean los días en que no informó). */
export function serieDe(historial: Record<string, FotoTasas>, elegir: (f: FotoTasas) => number | null | undefined): PuntoTasa[] {
  return Object.keys(historial)
    .sort()
    .map((fecha) => ({ fecha, tna: elegir(historial[fecha]!) }))
    .filter((p): p is PuntoTasa => typeof p.tna === "number" && p.tna > 0);
}

export type CambioTasa = {
  entidad: string;
  serie: PuntoTasa[];
  actual: number;
  /** Diferencia en puntos (fracción: 0,01 = 1 punto) entre la última tasa y la primera guardada. */
  cambio: number;
  desde: string;
};

/**
 * La tasa a 30 días de cada banco (para clientes) y cuánto cambió, ordenados por tasa actual. `bancoDe` dice de qué
 * banco es cada nombre: la fuente puede mandar "BANCO MARIVA S.A." y "Banco Mariva", y son una sola serie. Si un día
 * están los dos, vale el nombre que se guardó primero.
 */
export function cambiosPlazoFijo(historial: Record<string, FotoTasas>, bancoDe: (entidad: string) => string = (e) => e): CambioTasa[] {
  const nombres = new Map<string, Set<string>>();
  for (const fecha of Object.keys(historial).sort()) {
    for (const entidad of Object.keys(historial[fecha]!.plazoFijo)) {
      const banco = bancoDe(entidad);
      nombres.set(banco, (nombres.get(banco) ?? new Set()).add(entidad));
    }
  }
  const salida: CambioTasa[] = [];
  for (const variantes of nombres.values()) {
    const [entidad] = variantes;
    if (entidad === undefined) continue;
    const serie = serieDe(historial, (f) => {
      const fila = [...variantes].map((v) => f.plazoFijo[v]).find((x) => x?.tna || x?.tnaNoClientes);
      return fila?.tna ?? fila?.tnaNoClientes;
    });
    const primera = serie[0];
    const ultima = serie.at(-1);
    if (!primera || !ultima) continue;
    salida.push({ entidad, serie, actual: ultima.tna, cambio: d(ultima.tna).minus(primera.tna).toNumber(), desde: primera.fecha });
  }
  return salida.sort((a, b) => b.actual - a.actual || a.entidad.localeCompare(b.entidad, "es"));
}

/** Primer y último día guardados, y cuántos días hay. */
export function rangoHistorial(historial: Record<string, FotoTasas>): { desde: string; hasta: string; dias: number } | null {
  const fechas = Object.keys(historial).sort();
  if (fechas.length === 0) return null;
  return { desde: fechas[0]!, hasta: fechas.at(-1)!, dias: fechas.length };
}
