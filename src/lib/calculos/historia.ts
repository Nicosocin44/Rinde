import type { VelaCompacta } from "./activo";
import { sumarDias, type FechaISO } from "./fechas";

/**
 * Los gráficos de las fichas abren en "1A". La página manda esos precios y un poco más; los años anteriores se piden
 * recién cuando alguien elige 5A o Máx (CEPU tiene precios desde 2001: eran casi 800 KB de datos por ficha).
 */
export const DIAS_DE_ENTRADA = 400;

/** Un activo que opera poco puede tener pocos precios en un año: mandamos al menos estos. */
const MINIMO_DE_ENTRADA = 30;

/** Un precio para el gráfico, sin los decimales que deja una división (5,4973121098…). Se muestra con 2. */
export function redondearPrecio(x: number): number {
  return Number(x.toFixed(Math.abs(x) >= 1 ? 6 : 10));
}

const redondearVela = (v: VelaCompacta): VelaCompacta => [v[0], redondearPrecio(v[1]), redondearPrecio(v[2]), redondearPrecio(v[3]), redondearPrecio(v[4])];

export function redondearVelas(velas: VelaCompacta[]): VelaCompacta[] {
  return velas.map(redondearVela);
}

/**
 * Deja lo último de la serie y de sus velas. `antesDe` es la fecha desde la que hay datos: lo anterior quedó afuera y se
 * puede pedir. null si entró todo.
 */
export function recortarHistoria(
  serie: [FechaISO, number][],
  velas?: VelaCompacta[],
  dias = DIAS_DE_ENTRADA,
): { serie: [FechaISO, number][]; velas?: VelaCompacta[]; antesDe: FechaISO | null } {
  const ultima = serie.at(-1)?.[0];
  const desde = ultima ? sumarDias(ultima, -dias) : "";
  const corte = Math.min(
    serie.findIndex(([f]) => f >= desde),
    Math.max(0, serie.length - MINIMO_DE_ENTRADA),
  );
  const antesDe = corte > 0 ? serie[corte]![0] : null;
  const recientes = antesDe ? serie.slice(corte) : serie;
  return {
    serie: recientes.map(([f, v]) => [f, redondearPrecio(v)]),
    velas: velas && redondearVelas(antesDe ? velas.filter((v) => v[0] >= antesDe) : velas),
    antesDe,
  };
}

/** Pone los años anteriores delante de lo que ya está en pantalla, sin repetir fechas. */
export function unirHistoria<T extends [FechaISO, ...number[]]>(anterior: T[], reciente: T[]): T[] {
  const primera = reciente[0]?.[0];
  return primera ? [...anterior.filter((p) => p[0] < primera), ...reciente] : anterior;
}
