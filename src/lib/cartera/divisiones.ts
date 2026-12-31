import { divisionesConocidas } from "@/lib/activos/divisiones";
import type { Division } from "@/lib/calculos/activo";
import type { Movimiento } from "@/lib/calculos/cartera";
import { d } from "@/lib/calculos/decimal";
import { diasEntre } from "@/lib/calculos/fechas";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { fechaCorta, numero } from "@/lib/format";
import { leerNotaTenencia } from "./brokers/balanz";

/**
 * Los movimientos en cantidades de hoy. Quien compró 10 YPF en marzo de 2026 tiene 100 desde el 3 de agosto: sin esto, la
 * cartera contaba 10 al precio de las de ahora y mostraba una pérdida que no existe. Lo que se cargó no se modifica:
 * esto se calcula cada vez, y la pantalla muestra las dos cosas. Puro, sin red.
 */

export type Cambio = { cantidad: string; divisiones: Division[] };

/** Hasta cuántos días antes puede ser el precio con el que se compara (la historia es semanal, y hay feriados). */
const MAX_DIAS = 14;

function precioDeEseDia(serie: [string, number][] | undefined, fecha: string): number | null {
  const p = serie?.findLast(([f]) => f <= fecha);
  return p && diasEntre(p[0], fecha) <= MAX_DIAS ? p[1] : null;
}

/**
 * Qué divisiones le faltan a un movimiento: las posteriores a su fecha. Lo que sale de una tenencia (una foto o el Excel
 * de Balanz) trae las cantidades del día de la tenencia, no las de la compra. Y hay brokers que ya ajustan las
 * operaciones viejas, o quien carga a mano lo que ve hoy: si lo que pagó está más cerca del precio de ese día en
 * unidades de hoy que del original, ya está ajustado.
 */
function leFaltan(m: Movimiento, divisiones: Division[], historia: [string, number][] | undefined): Division[] {
  const tenencia = leerNotaTenencia(m.nota);
  const faltan = divisiones.filter((v) => v.fecha > (tenencia?.fecha ?? m.fecha));
  if (!faltan.length || tenencia) return faltan;
  const deHoy = precioDeEseDia(historia, m.fecha);
  const pagado = Number(m.precio);
  if (!deHoy || !(pagado > 0)) return faltan;
  const original = faltan.reduce((p, v) => (p * v.nuevas) / v.viejas, deHoy);
  const distancia = (precio: number) => Math.abs(Math.log(pagado / precio));
  return distancia(deHoy) < distancia(original) ? [] : faltan;
}

export function enCantidadesDeHoy(movimientos: Movimiento[], precios: Pick<PreciosCartera, "divisiones" | "historicos">): { movimientos: Movimiento[]; cambios: Map<string, Cambio> } {
  const cambios = new Map<string, Cambio>();
  const alDia = movimientos.map((m) => {
    const divisiones = precios.divisiones?.[m.activoId];
    if (!divisiones?.length || (m.tipo !== "compra" && m.tipo !== "venta")) return m;
    const faltan = leFaltan(m, divisiones, precios.historicos[m.activoId]);
    if (!faltan.length) return m;
    const nuevas = faltan.reduce((x, v) => x.mul(v.nuevas), d(1));
    const viejas = faltan.reduce((x, v) => x.mul(v.viejas), d(1));
    const cantidad = d(m.cantidad).mul(nuevas).div(viejas).toString();
    cambios.set(m.id, { cantidad, divisiones: faltan });
    return { ...m, cantidad, precio: d(m.precio).mul(viejas).div(nuevas).toString() };
  });
  return { movimientos: cambios.size ? alDia : movimientos, cambios };
}

/**
 * Lo mismo al importar, para comparar lo que hay en la cartera con lo que trae el archivo. De un activo nuevo todavía no
 * hay precios: sus divisiones salen de la tabla.
 */
export function enCantidadesDeHoyAlImportar(movimientos: Movimiento[], precios: Pick<PreciosCartera, "divisiones" | "historicos"> | null): Movimiento[] {
  const divisiones = Object.fromEntries(
    [...new Set(movimientos.map((m) => m.activoId))].map((id) => {
      const [tipo = "", ticker = ""] = id.split(":");
      return [id, precios?.divisiones?.[id] ?? divisionesConocidas(tipo, ticker)];
    }),
  );
  return enCantidadesDeHoy(movimientos, { divisiones, historicos: precios?.historicos ?? {} }).movimientos;
}

/** "cada una pasó a ser 10 el 3 ago 2026", "cada 4 pasaron a ser 15 el 17 nov 2022", "se dividió 2 veces desde entonces". */
export function textoDivisiones(divisiones: Division[]): string {
  if (divisiones.length > 1) return `se dividió ${divisiones.length} veces desde entonces`;
  const { nuevas, viejas, fecha } = divisiones[0]!;
  return `${viejas === 1 ? "cada una pasó" : `cada ${viejas} pasaron`} a ser ${numero(nuevas, 2, 0)} el ${fechaCorta(fecha, true)}`;
}
