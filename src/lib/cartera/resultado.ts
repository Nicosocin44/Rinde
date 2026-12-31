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
  /** Si se gana o se pierde solo por lo que hizo el dólar (ver `porElDolar`). */
  dolar: "suba" | "baja" | null;
};

export type ResultadoCartera = {
  porActivo: Map<string, Resultado>;
  /** La suma de los que tienen costo. */
  total: { costo: Dec; ganancia: Dec; variacion: Dec | null };
  /** Los que no entran en el total porque falta el dólar del día en que se compraron. */
  sinCosto: string[];
};

/**
 * Un bono en dólares puede bajar y aun así ganar en pesos, porque el dólar subió: "de US$ 78 a US$ 72" al lado de "+7 %"
 * parece un error. Dice cuándo pasa eso: la ganancia mirada en `unidad` no existe (o es al revés) en la moneda del activo.
 */
export function porElDolar(ganancia: Dec | null, enSuMoneda: Dec, moneda: Moneda, unidad: Moneda): "suba" | "baja" | null {
  if (!ganancia || moneda === unidad || ganancia.isZero()) return null;
  if (ganancia.gt(0) ? enSuMoneda.gt(0) : enSuMoneda.lt(0)) return null;
  return ganancia.gt(0) === (unidad === "ARS") ? "suba" : "baja";
}

/** Los movimientos con el precio y la comisión pasados a `unidad`, y los activos a los que les falta el dólar de algún día. */
function enUnidad(movimientos: Movimiento[], activos: ReadonlyMap<string, Activo>, unidad: Moneda, serieMep: [string, number][]) {
  const mepEn = mepDe(serieMep);
  const faltaDolar = new Set<string>();
  const convertidos = movimientos.flatMap((m): Movimiento[] => {
    const activo = activos.get(m.activoId);
    if (!activo) return [];
    const k = cambio(activo.moneda, unidad, mepEn(m.fecha));
    if (!k) {
      faltaDolar.add(m.activoId);
      return [];
    }
    return [{ ...m, precio: d(m.precio).mul(k).toString(), comision: m.comision ? d(m.comision).mul(k).toString() : undefined }];
  });
  return { convertidos, faltaDolar };
}

export function resultadoCartera(posiciones: PosicionValuada[], movimientos: Movimiento[], activos: Activo[], unidad: Moneda, serieMep: [string, number][], mepHoy: number): ResultadoCartera {
  const mapa = new Map(activos.map((a) => [a.id, a]));
  // Con los importes en `unidad`, el costo sale de la misma cuenta de siempre.
  const { convertidos, faltaDolar } = enUnidad(movimientos, mapa, unidad, serieMep);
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
    porActivo.set(p.activoId, { costo, valor, ganancia, variacion: ganancia && costo?.gt(0) ? ganancia.div(costo) : null, dolar: porElDolar(ganancia, p.noRealizado, p.activo.moneda, unidad) });
    if (!costo) continue;
    // Sin precio de hoy vale lo que costó: no suma ni resta ganancia.
    costoTotal = costoTotal.plus(p.sinPrecio ? valor : costo);
    gananciaTotal = gananciaTotal.plus(ganancia ?? CERO);
  }
  return { porActivo, total: { costo: costoTotal, ganancia: gananciaTotal, variacion: costoTotal.gt(0) ? gananciaTotal.div(costoTotal) : null }, sinCosto };
}

/**
 * Cuánto te había costado lo que tenías en cada fecha: la segunda línea del gráfico. Es la cuenta de «Te costó» llevada
 * hacia atrás, así que termina en ese número y la distancia hasta lo que valía es lo que ganabas. Null si falta el
 * dólar de alguna compra: una línea a la que le falta una parte diría una ganancia que no es.
 */
export function costoEnElTiempo(fechas: string[], resultado: ResultadoCartera, movimientos: Movimiento[], activos: Activo[], unidad: Moneda, serieMep: [string, number][]): [string, number][] | null {
  const mapa = new Map(activos.map((a) => [a.id, a]));
  const { convertidos, faltaDolar } = enUnidad(movimientos, mapa, unidad, serieMep);
  if (faltaDolar.size > 0 || resultado.sinCosto.length > 0) return null;

  // El costo solo cambia los días con movimientos: por activo, cuánto subió o bajó cada uno de esos días.
  const porActivo = new Map<string, Movimiento[]>();
  for (const m of convertidos) porActivo.set(m.activoId, [...(porActivo.get(m.activoId) ?? []), m]);
  const saltos: [string, Dec][] = [];
  for (const [id, propios] of porActivo) {
    let antes = CERO;
    for (const fecha of [...new Set(propios.map((m) => m.fecha))].sort()) {
      const costo = derivarPosiciones(propios, mapa, fecha).get(id)?.costoTotal ?? CERO;
      saltos.push([fecha, costo.minus(antes)]);
      antes = costo;
    }
  }
  saltos.sort(([a], [b]) => a.localeCompare(b));

  let acumulado = CERO;
  let i = 0;
  return fechas.map((fecha, n) => {
    for (; i < saltos.length && saltos[i]![0] <= fecha; i++) acumulado = acumulado.plus(saltos[i]![1]);
    // El último punto es el «Te costó» de la pantalla (que a lo que hoy no tiene precio lo cuenta por lo que vale).
    return [fecha, (n === fechas.length - 1 ? resultado.total.costo : acumulado).toNumber()];
  });
}

/** Un día del gráfico: cuánto tenías y cuánto te había costado (null si no lo sabemos). La diferencia es lo que ganabas. */
export type DiaCartera = { fecha: string; tenias: number; costo: number | null };

/**
 * La cartera día por día, desde la primera compra. Ese día todavía no ganabas nada: tenías lo que pagaste. Con el precio
 * de cierre, el gráfico arrancaba ya con una ganancia (o una pérdida) y no se veía de dónde salía. Es la misma base que
 * usa el rendimiento (`analizarCartera`).
 */
export function carteraEnElTiempo(serie: { fecha: string; ars: number; usd: number }[], resultado: ResultadoCartera, movimientos: Movimiento[], activos: Activo[], unidad: Moneda, serieMep: [string, number][]): DiaCartera[] {
  const costos = costoEnElTiempo(serie.map((p) => p.fecha), resultado, movimientos, activos, unidad, serieMep);
  return serie.map((p, i) => {
    const costo = costos?.[i]?.[1] ?? null;
    const vale = unidad === "USD" ? p.usd : p.ars;
    // Con un solo punto, el primero es también hoy: ahí vale lo que vale.
    return { fecha: p.fecha, tenias: i === 0 && serie.length > 1 && costo !== null ? costo : vale, costo };
  });
}

/**
 * Sin el principio en el que no pasó nada: plata depositada que todavía no se había invertido, o algo de lo que nadie
 * publica precios viejos. Queda el último día en cero, que es de donde sale la línea. Si nunca se movió, queda todo.
 */
export function sinTramoQuieto(dias: DiaCartera[]): DiaCartera[] {
  const primero = dias.findIndex((p) => p.costo === null || Math.abs(p.tenias - p.costo) >= 0.01);
  return primero > 1 ? dias.slice(primero - 1) : dias;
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
