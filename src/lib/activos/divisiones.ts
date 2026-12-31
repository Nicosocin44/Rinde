import { DIVISIONES_ACCIONES, DIVISIONES_CEDEARS } from "@data/ar/divisiones";
import { aDivision, type Division } from "@/lib/calculos/activo";
import { d, type Num } from "@/lib/calculos/decimal";

/** Las divisiones que conocemos de un CEDEAR o una acción, de la más vieja a la más nueva. Lo demás no se divide. */
export function divisionesConocidas(tipo: string, ticker: string): Division[] {
  const tabla = tipo === "cedear" ? DIVISIONES_CEDEARS : tipo === "accion" ? DIVISIONES_ACCIONES : {};
  const clave = ticker.toUpperCase();
  return Object.hasOwn(tabla, clave) ? tabla[clave]!.map(aDivision) : [];
}

/** Las que el día `desde` eran `cantidad`, cuántas son el día `hasta`. */
export function cantidadAl(cantidad: Num, divisiones: Division[], desde: string, hasta: string) {
  return divisiones.filter((v) => v.fecha > desde && v.fecha <= hasta).reduce((q, v) => q.mul(v.nuevas).div(v.viejas), d(cantidad));
}
