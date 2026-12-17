import { CERO, d, DIAS_ANIO, UNO, type Dec, type Num } from "./decimal";
import { diasEntre, sumarDias, sumarMeses, type FechaISO } from "./fechas";

/**
 * Plazo fijo en UVA. La UVA sube todos los días con el CER, que reparte la inflación mensual así: del 16 de un mes al 15
 * del siguiente se aplica, en partes iguales por día, la inflación del mes anterior (del 16 de diciembre al 15 de enero,
 * la de noviembre). Todas las tasas entran como fracción (0.02 = 2 %).
 */

export type ValorUva = { fecha: FechaISO; valor: Num };

/** El 15 en que termina el tramo de ajuste al que pertenece el día siguiente a `fecha`. */
function finDeTramo(fecha: FechaISO): FechaISO {
  const quince = `${fecha.slice(0, 7)}-15`;
  return fecha < quince ? quince : sumarMeses(quince, 1);
}

/** El mes (AAAA-MM) cuya inflación mueve la UVA ese día: del 16 al fin de mes, la del mes anterior; hasta el 15, la de dos antes. */
export function mesQueAjusta(fecha: FechaISO): string {
  const primero = `${fecha.slice(0, 7)}-01`;
  return sumarMeses(primero, Number(fecha.slice(8, 10)) >= 16 ? -1 : -2).slice(0, 7);
}

/** Cuántas inflaciones mensuales entran entre dos fechas: cada tramo del 16 al 15 vale 1, y las puntas, su parte en días. */
export function tramosUva(desde: FechaISO, hasta: FechaISO): Dec {
  let total = CERO;
  let fecha = desde;
  while (fecha < hasta) {
    const fin = finDeTramo(fecha);
    const inicio = sumarMeses(fin, -1);
    const corte = fin < hasta ? fin : hasta;
    total = total.plus(d(diasEntre(fecha, corte)).div(diasEntre(inicio, fin)));
    fecha = corte;
  }
  return total;
}

/** La UVA de una fecha que todavía no se publicó, si la inflación fuera igual todos los meses desde la última publicada. */
export function proyectarUva(ultima: ValorUva, hasta: FechaISO, inflacionMensual: Num): Dec {
  return d(ultima.valor).mul(UNO.plus(inflacionMensual).pow(tramosUva(ultima.fecha, hasta)));
}

/**
 * Lo que se cobra: el capital, en UVA, al valor del día que vence, más el interés sobre ese capital ya ajustado.
 * Ej.: $ 1.000.000 con la UVA de 2.000 a 2.100 en 180 días y 1 % anual → 1.050.000 + 5.178,08.
 */
export function plazoFijoUva(monto: Num, uvaInicial: Num, uvaFinal: Num, tna: Num, dias: Num): { ajuste: Dec; interes: Dec; total: Dec } {
  const capital = d(monto).mul(uvaFinal).div(uvaInicial);
  const interes = capital.mul(tna).mul(dias).div(DIAS_ANIO);
  return { ajuste: capital.minus(monto), interes, total: capital.plus(interes) };
}

/**
 * La inflación mensual con la que el UVA y el tradicional dan lo mismo: con más, gana el UVA; con menos, el tradicional.
 * Despeja π de (1 + TNA·d/365) = (UVA última / UVA inicial) · (1 + π)^tramos · (1 + TNA extra·d/365).
 * null si todo el plazo ya tiene la UVA publicada (no queda nada por suponer).
 */
export function inflacionQueIguala({ inicial, ultima, dias, tnaTradicional, tnaExtra }: { inicial: ValorUva; ultima: ValorUva; dias: number; tnaTradicional: Num; tnaExtra: Num }): Dec | null {
  const tramos = tramosUva(ultima.fecha, sumarDias(inicial.fecha, dias));
  if (tramos.lte(0)) return null;
  const factor = (tna: Num) => UNO.plus(d(tna).mul(dias).div(DIAS_ANIO));
  return factor(tnaTradicional).div(factor(tnaExtra)).mul(inicial.valor).div(ultima.valor).pow(UNO.div(tramos)).minus(1);
}
