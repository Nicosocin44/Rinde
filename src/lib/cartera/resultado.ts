import { derivarPosiciones, divisorPrecio, importe, type Activo, type Moneda, type Movimiento, type PosicionValuada } from "@/lib/calculos/cartera";
import { CERO, d, UNO, type Dec } from "@/lib/calculos/decimal";

/**
 * Lo que se lee en Mi cartera: cuánto te costó lo que tenés, cuánto vale hoy y cuánto ganás, todo en la misma moneda (la
 * que elige la persona), así las filas suman el total. Y de cada movimiento, qué pasó desde entonces. Puro, sin red.
 *
 * Lo que se pagó en la otra moneda se pasa al MEP del día de cada compra, no al de hoy. Si no tenemos el dólar de ese
 * día, no se supone: ese activo queda sin costo y se avisa.
 */

/** Pesos por dólar (MEP) de una fecha, o null si no lo tenemos. */
export type MepDe = (fecha: string) => number | null;

/** El último MEP publicado hasta esa fecha. A diferencia de la valuación, antes del primer dato de la serie no hay valor. */
export const mepDe =
  (serie: [string, number][]): MepDe =>
  (fecha) =>
    serie.findLast(([f]) => f <= fecha)?.[1] ?? null;

/** Por cuánto se multiplica un importe del activo para verlo en `unidad`, o null si falta el dólar de ese día. */
function cambio(moneda: Moneda, unidad: Moneda, mep: number | null): Dec | null {
  if (moneda === unidad) return UNO;
  if (!mep) return null;
  return unidad === "ARS" ? d(mep) : UNO.div(mep);
}

export type Resultado = {
  /** Lo que costó lo que todavía tenés, con comisiones. Null si falta el dólar de alguna compra. */
  costo: Dec | null;
  valor: Dec;
  /** Null si no se sabe el costo o si no hay precio de hoy (está valuado al costo: no hay ganancia que mostrar). */
  ganancia: Dec | null;
  variacion: Dec | null;
};

export type ResultadoCartera = {
  porActivo: Map<string, Resultado>;
  /** La suma de los que tienen costo. */
  total: { costo: Dec; ganancia: Dec; variacion: Dec | null };
  /** Los que no entran en el total porque falta el dólar del día en que se compraron. */
  sinCosto: string[];
};

export function resultadoCartera(posiciones: PosicionValuada[], movimientos: Movimiento[], activos: Activo[], unidad: Moneda, serieMep: [string, number][], mepHoy: number): ResultadoCartera {
  const mapa = new Map(activos.map((a) => [a.id, a]));
  const mepEn = mepDe(serieMep);
  const faltaDolar = new Set<string>();
  // Los mismos movimientos con el precio y la comisión pasados a `unidad`: el costo sale de la misma cuenta de siempre.
  const convertidos = movimientos.flatMap((m): Movimiento[] => {
    const activo = mapa.get(m.activoId);
    if (!activo) return [];
    const k = cambio(activo.moneda, unidad, mepEn(m.fecha));
    if (!k) {
      faltaDolar.add(m.activoId);
      return [];
    }
    return [{ ...m, precio: d(m.precio).mul(k).toString(), comision: m.comision ? d(m.comision).mul(k).toString() : undefined }];
  });
  const costos = derivarPosiciones(convertidos, mapa);

  const porActivo = new Map<string, Resultado>();
  const sinCosto: string[] = [];
  let costoTotal = CERO;
  let gananciaTotal = CERO;
  for (const p of posiciones) {
    const valor = unidad === "ARS" ? p.valorArs : p.valorArs.div(mepHoy);
    const costo = faltaDolar.has(p.activoId) ? null : (costos.get(p.activoId)?.costoTotal ?? CERO);
    if (!costo) sinCosto.push(p.activo.nombre);
    const ganancia = costo && !p.sinPrecio ? valor.minus(costo) : null;
    porActivo.set(p.activoId, { costo, valor, ganancia, variacion: ganancia && costo?.gt(0) ? ganancia.div(costo) : null });
    if (!costo) continue;
    // Sin precio de hoy vale lo que costó: no suma ni resta ganancia.
    costoTotal = costoTotal.plus(p.sinPrecio ? valor : costo);
    gananciaTotal = gananciaTotal.plus(ganancia ?? CERO);
  }
  return { porActivo, total: { costo: costoTotal, ganancia: gananciaTotal, variacion: costoTotal.gt(0) ? gananciaTotal.div(costoTotal) : null }, sinCosto };
}

/** Lo que se pagó (o se cobró) de verdad en un movimiento, en la moneda del activo: con la comisión sumada o restada. */
export function totalMovimiento(m: Movimiento, activo: Activo): Dec {
  const bruto = importe(m, activo.tipo);
  const comision = d(m.comision ?? 0);
  if (m.tipo === "compra" || m.tipo === "deposito") return bruto.plus(comision);
  if (m.tipo === "venta" || m.tipo === "retiro") return bruto.minus(comision);
  return bruto;
}

/** Cuánto cambió desde una compra: lo que valen hoy esas unidades contra lo que se pagó, en `unidad`. Null si falta un dato. */
export function desdeLaCompra(m: Movimiento, activo: Activo, precioHoy: Dec | null, unidad: Moneda, mepEn: MepDe, mepHoy: number): Dec | null {
  if (m.tipo !== "compra" || !precioHoy) return null;
  const entonces = cambio(activo.moneda, unidad, mepEn(m.fecha));
  const ahora = cambio(activo.moneda, unidad, mepHoy);
  const pagado = totalMovimiento(m, activo);
  if (!entonces || !ahora || pagado.lte(0)) return null;
  const vale = d(m.cantidad).mul(precioHoy).div(divisorPrecio(activo.tipo));
  return vale.mul(ahora).div(pagado.mul(entonces)).minus(1);
}

/**
 * Lo que dejó cada venta, contra el costo promedio de lo que había ese día (la misma regla que `derivarPosiciones`), en
 * la moneda del activo. Por id de movimiento.
 */
export function resultadoDeVentas(movimientos: Movimiento[], activos: Activo[]): Map<string, { ganancia: Dec; variacion: Dec | null }> {
  const mapa = new Map(activos.map((a) => [a.id, a]));
  const orden = (m: Movimiento) => (m.tipo === "venta" || m.tipo === "retiro" ? 1 : 0);
  const ordenados = movimientos.filter((m) => m.tipo === "compra" || m.tipo === "venta").sort((a, b) => a.fecha.localeCompare(b.fecha) || orden(a) - orden(b));
  const tenencia = new Map<string, { cantidad: Dec; costo: Dec }>();
  const salida = new Map<string, { ganancia: Dec; variacion: Dec | null }>();
  for (const m of ordenados) {
    const activo = mapa.get(m.activoId);
    if (!activo) continue;
    const t = tenencia.get(m.activoId) ?? { cantidad: CERO, costo: CERO };
    if (m.tipo === "compra") {
      tenencia.set(m.activoId, { cantidad: t.cantidad.plus(m.cantidad), costo: t.costo.plus(totalMovimiento(m, activo)) });
      continue;
    }
    const pedida = d(m.cantidad);
    const vendida = pedida.gt(t.cantidad) ? t.cantidad : pedida;
    // Se vendió más de lo que figura comprado: no se sabe cuánto costó, así que no se dice cuánto dejó.
    const costo = t.cantidad.isZero() ? CERO : t.costo.mul(vendida).div(t.cantidad);
    if (pedida.lte(t.cantidad)) {
      const ganancia = totalMovimiento(m, activo).minus(costo);
      salida.set(m.id, { ganancia, variacion: costo.gt(0) ? ganancia.div(costo) : null });
    }
    tenencia.set(m.activoId, { cantidad: t.cantidad.minus(vendida), costo: t.costo.minus(costo) });
  }
  return salida;
}
