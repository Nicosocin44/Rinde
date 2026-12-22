import type { Activo, Movimiento } from "./cartera";
import { esCuenta, importe } from "./cartera";
import { CERO, D, d, type Dec, type Num } from "./decimal";
import { sumarDias, type FechaISO } from "./fechas";

/**
 * La plata que entró por ventas, dividendos y cupones y que, según lo cargado, todavía no se volvió a poner en nada.
 *
 * Se recorre en orden: cada cobro suma y cada compra o depósito posterior resta (primero de lo cobrado en su misma
 * moneda; lo que falte, de la otra, al MEP). En un mismo día, los cobros van antes que las compras: así, si no se sabe
 * el orden, se cuenta de menos y no de más. Los retiros de cuentas no suman: es plata que la persona sacó para usar.
 */
export type SinReinvertir = { ars: Dec; usd: Dec; /** Fecha del último cobro de la ventana. */ ultimo: FechaISO };

export const VENTANA_COBROS_DIAS = 45;

export function sinReinvertir(movimientos: readonly Movimiento[], activos: ReadonlyMap<string, Activo>, hoy: FechaISO, mep: Num, ventana = VENTANA_COBROS_DIAS): SinReinvertir | null {
  const desde = sumarDias(hoy, -ventana);
  const cambio = d(mep);
  const esCobro = (m: Movimiento, a: Activo) => !esCuenta(a.tipo) && (m.tipo === "venta" || m.tipo === "cupon" || m.tipo === "dividendo" || m.tipo === "interes");
  const deLaVentana = movimientos
    .flatMap((m) => {
      const a = activos.get(m.activoId);
      return a && m.fecha > desde && m.fecha <= hoy ? [{ m, a, cobro: esCobro(m, a) }] : [];
    })
    .sort((x, y) => x.m.fecha.localeCompare(y.m.fecha) || Number(y.cobro) - Number(x.cobro));

  const saldo = { ARS: CERO, USD: CERO };
  let ultimo: FechaISO | null = null;
  for (const { m, a, cobro } of deLaVentana) {
    const comision = d(m.comision ?? 0);
    if (cobro) {
      const neto = importe(m, a.tipo).minus(comision);
      if (neto.lte(0)) continue;
      saldo[a.moneda] = saldo[a.moneda].plus(neto);
      ultimo = m.fecha;
    } else if (m.tipo === "compra" || m.tipo === "deposito") {
      const otra = a.moneda === "ARS" ? "USD" : "ARS";
      const monto = importe(m, a.tipo).plus(comision);
      const propio = D.min(saldo[a.moneda], monto);
      saldo[a.moneda] = saldo[a.moneda].minus(propio);
      const falta = monto.minus(propio);
      if (cambio.lte(0)) continue;
      const enOtra = a.moneda === "ARS" ? falta.div(cambio) : falta.mul(cambio);
      saldo[otra] = D.max(CERO, saldo[otra].minus(enOtra));
    }
  }
  if (!ultimo || (saldo.ARS.isZero() && saldo.USD.isZero())) return null;
  return { ars: saldo.ARS, usd: saldo.USD, ultimo };
}
