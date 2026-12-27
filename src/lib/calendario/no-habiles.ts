import byma from "@data/ar/calendario-byma.json";
import { pais } from "@/config/countries/ar";
import type { FechaISO } from "@/lib/calculos/fechas";

/**
 * Qué días no opera BYMA y qué días no liquida. No son los mismos, ni son la lista de feriados:
 *
 * - En un puente turístico, el Día del Bancario y el 24/12 hay rueda, pero no se liquida: una compra a 24 hs se paga el
 *   hábil siguiente y no hay caución (BYMA Data no informa ninguna).
 * - El 31/12 no hay rueda ni se liquida, aunque no es feriado.
 *
 * Los feriados salen de ArgentinaDatos; lo que cambia BYMA, de su calendario bursátil (data/ar/calendario-byma.json, que
 * se copia a mano cuando BYMA publica el del año). scripts/rueda.mjs usa la misma tabla para fechar el historial.
 */

export type Feriado = { fecha: FechaISO; nombre?: string; tipo?: string };

export type DiasNoHabiles = {
  /** No se opera: para saber si el mercado abre y de qué rueda es un precio. */
  sinRueda: ReadonlySet<FechaISO>;
  /** No se liquida (incluye los días sin rueda): para la fecha en que se paga o se cobra, y para la caución. */
  sinLiquidacion: ReadonlySet<FechaISO>;
};

const CON_RUEDA: Record<FechaISO, string> = byma.conRuedaSinLiquidacion;
const SIN_RUEDA: Record<FechaISO, string> = byma.sinRueda;

/**
 * Los días con rueda pero sin liquidación. Un puente que todavía no está en la tabla cuenta igual: desde noviembre de 2025
 * BYMA operó en todos.
 */
const conRueda = (feriados: Feriado[]) => new Set([...Object.keys(CON_RUEDA), ...feriados.filter((f) => f.tipo === "puente").map((f) => f.fecha)]);

export function diasNoHabiles(feriados: Feriado[]): DiasNoHabiles {
  const operan = conRueda(feriados);
  const sinRueda = new Set([...feriados.map((f) => f.fecha).filter((f) => !operan.has(f)), ...Object.keys(SIN_RUEDA)]);
  return { sinRueda, sinLiquidacion: new Set([...sinRueda, ...operan]) };
}

/** Con la lista fija de countries/ar.ts: si la API de feriados no responde, y en el navegador. */
export const NO_HABILES_RESPALDO: DiasNoHabiles = diasNoHabiles(pais.feriadosRespaldo.map((fecha) => ({ fecha })));

export type DiaEspecial = { fecha: FechaISO; nombre: string; etiqueta: "Feriado" | "Sin rueda" | "No se liquida" };

/** Los días en los que BYMA no opera o no liquida, con su nombre, para el calendario. Uno por fecha, en orden. */
export function diasEspeciales(feriados: Feriado[]): DiaEspecial[] {
  const operan = conRueda(feriados);
  const dias = new Map<FechaISO, DiaEspecial>();
  for (const [fecha, nombre] of Object.entries(SIN_RUEDA)) dias.set(fecha, { fecha, nombre, etiqueta: "Sin rueda" });
  for (const [fecha, nombre] of Object.entries(CON_RUEDA)) dias.set(fecha, { fecha, nombre, etiqueta: "No se liquida" });
  for (const f of feriados) dias.set(f.fecha, { fecha: f.fecha, nombre: f.nombre ?? "Feriado", etiqueta: operan.has(f.fecha) ? "No se liquida" : "Feriado" });
  return [...dias.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}
