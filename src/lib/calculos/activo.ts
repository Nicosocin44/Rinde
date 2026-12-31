import type { DefinicionBono } from "./bonos";
import { d, UNO, type Num } from "./decimal";
import { diasEntre, sumarDias, type FechaISO } from "./fechas";

/**
 * Datos de la ficha de un activo (CEDEAR o acción): rendimiento por período, rango, volatilidad, máxima caída,
 * la serie en dólares y cuánto más caro o barato sale su dólar implícito contra el MEP.
 * Todo sale de los cierres diarios; ninguna función inventa un dato si la serie no alcanza (devuelve null).
 */

export type Vela = { fecha: FechaISO; apertura: number; maximo: number; minimo: number; cierre: number; volumen: number };

/** Días hábiles por año, para anualizar la volatilidad. */
export const RUEDAS_POR_ANIO = 252;

/**
 * Corta la serie en el último salto de más de 55 % en un día (cambio de ratio de un CEDEAR o split no ajustado):
 * antes del salto los precios no son comparables con los de hoy. Mismo criterio que la cartera.
 */
export function cortarEnSalto<T extends { cierre: number }>(serie: T[], umbral = 0.55): T[] {
  for (let i = serie.length - 1; i > 0; i--) {
    const anterior = serie[i - 1]!.cierre;
    if (anterior <= 0) continue;
    const r = d(serie[i]!.cierre).div(anterior);
    if (r.gt(UNO.plus(umbral)) || r.lt(UNO.minus(umbral))) return serie.slice(i);
  }
  return serie;
}

/**
 * Suma a los cierres el precio en vivo. La historia de data912 llega hasta la rueda anterior: sin esto, el gráfico muestra
 * el cierre de ayer al lado de la variación de hoy. `fecha` es el día de la rueda de ese precio (un sábado, el viernes):
 * si la historia ya la tiene, no se toca.
 */
export function conPrecioActual(serie: { fecha: FechaISO; cierre: number }[], precio: number | null, fecha: FechaISO): { fecha: FechaISO; cierre: number }[] {
  const ultimo = serie.at(-1);
  if (!precio || precio <= 0 || (ultimo && ultimo.fecha >= fecha)) return serie;
  return [...serie, { fecha, cierre: precio }];
}

/** Pasos de precio, del más grande al más chico, para redondear un cierre. */
const PASOS_DE_PRECIO = [500, 100, 50, 25, 10, 5, 1, 0.5, 0.25, 0.1, 0.05, 0.01];

/**
 * El cierre contra el que se mide la variación del día: precio / (1 + variación). No sale de la historia, que puede estar
 * atrasada y cuyo último operado no siempre es el cierre oficial de BYMA: así, precio, variación y cierre siempre coinciden.
 * data912 corta la variación en dos decimales (0,5128 % llega como 0,51 %): de todos los cierres posibles dentro de ese
 * margen (0,01 %) va el más redondo, que es como cotiza. null si falta un dato.
 */
export function cierreAnterior(precio: number | null, variacion: number | null): number | null {
  if (!precio || precio <= 0 || variacion === null || variacion <= -1) return null;
  if (variacion === 0) return precio;
  const exacto = d(precio).div(UNO.plus(variacion));
  const borde = d(precio).div(UNO.plus(variacion).plus(variacion < 0 ? -0.0001 : 0.0001));
  const [desde, hasta] = exacto.lt(borde) ? [exacto, borde] : [borde, exacto];
  for (const paso of PASOS_DE_PRECIO) {
    const candidato = desde.div(paso).ceil().mul(paso);
    if (candidato.lte(hasta)) return candidato.toNumber();
  }
  return exacto.toNumber();
}

/** Último cierre en o antes de una fecha (la serie viene ordenada). */
function cierreHasta<T extends { fecha: FechaISO; cierre: number }>(serie: T[], fecha: FechaISO): T | null {
  let encontrado: T | null = null;
  for (const p of serie) {
    if (p.fecha > fecha) break;
    encontrado = p;
  }
  return encontrado;
}

/** Variación del último cierre contra el cierre en o antes de `desde`. null si la serie empieza después. */
export function variacionDesde(serie: { fecha: FechaISO; cierre: number }[], desde: FechaISO): number | null {
  const ultimo = serie.at(-1);
  const base = cierreHasta(serie, desde);
  if (!ultimo || !base || base.cierre <= 0 || base === ultimo) return null;
  return d(ultimo.cierre).div(base.cierre).minus(1).toNumber();
}

/**
 * Los cierres contra los que se miden las variaciones del mes y del año de las tablas (los mismos días que usa
 * `rendimientos`), y el último cierre de la serie, para comprobar que es comparable con el precio de hoy.
 */
export type BasesPeriodo = { mes: number | null; anio: number | null; ultimo: number | null };

export function basesDePeriodo(serie: { fecha: FechaISO; cierre: number }[], hoy: FechaISO): BasesPeriodo {
  const base = (desde: FechaISO) => {
    const p = cierreHasta(serie, desde);
    return p && p.cierre > 0 ? p.cierre : null;
  };
  const ultimo = serie.at(-1)?.cierre;
  return { mes: base(sumarDias(hoy, -30)), anio: base(sumarDias(hoy, -365)), ultimo: ultimo && ultimo > 0 ? ultimo : null };
}

/** Cuántos días seguidos puede estar roto un precio en la fuente (los de noviembre de 2023 fueron dos). */
const MAX_DIAS_ROTOS = 3;

/**
 * Saca los días con el precio roto: se va más de un 30 % y a lo sumo tres días después vuelve a donde estaba. El 3/8/2023
 * data912 tiene a medio mercado a la mitad (Galicia: 898,80, 497,25 y 943,45), y la vuelta parecía un cambio de ratio: se
 * perdía la historia anterior o, peor, se la multiplicaba por dos. No se corrigen ni se rellenan: esos días no tienen
 * cierre. Un cambio de ratio o una devaluación no vuelven, así que quedan. Al final de la serie no se sabe: también queda.
 */
export function sinDiasRotos<T>(serie: T[], cierre: (p: T) => number): T[] {
  const lejos = (a: number, b: number) => (a < b * 0.7 ? -1 : a > b * 1.4 ? 1 : 0);
  const salida: T[] = [];
  for (let i = 0; i < serie.length; i++) {
    const antes = salida.length ? cierre(salida.at(-1)!) : 0;
    const lado = antes > 0 ? lejos(cierre(serie[i]!), antes) : 0;
    if (lado !== 0) {
      let rotos = 0;
      for (let k = 1; k <= MAX_DIAS_ROTOS && i + k < serie.length && !rotos; k++) {
        const despues = cierre(serie[i + k]!);
        if (Math.abs(despues / antes - 1) > 0.25) continue;
        if (serie.slice(i, i + k).every((p) => lejos(cierre(p), antes) === lado && lejos(cierre(p), despues) === lado)) rotos = k;
      }
      if (rotos) {
        i += rotos - 1;
        continue;
      }
    }
    salida.push(serie[i]!);
  }
  return salida;
}

/** Cierres ajustados por cambios de ratio y splits (`ajustarRatios`). Antes de un salto que no se puede explicar, la serie se corta. */
export function cierresAjustados(serie: { fecha: FechaISO; cierre: number }[]): { fecha: FechaISO; cierre: number }[] {
  const a = ajustarRatios(serie);
  return serie.slice(a.desde).map((p, i) => ({ fecha: p.fecha, cierre: p.cierre * a.factores[a.desde + i]! }));
}

/** Variación del precio de hoy contra un cierre anterior (fracción: 0,1 = +10 %). null sin precio o sin cierre. */
export function variacionContra(precioHoy: number | null | undefined, base: number | null): number | null {
  if (!precioHoy || precioHoy <= 0 || !base || base <= 0) return null;
  return d(precioHoy).div(base).minus(1).toNumber();
}

/**
 * Variación del mes y del año del precio de hoy. Si el precio de hoy se aleja más de 55 % del último cierre de la serie
 * (el umbral de un cambio de ratio), la serie no es comparable: hubo un cambio de ratio que todavía no tiene, o es de
 * otra especie. Entonces no hay número.
 */
export function variacionesDePeriodo(precioHoy: number | null | undefined, bases: BasesPeriodo, umbral = 0.55): { mes: number | null; anio: number | null } {
  const salto = variacionContra(precioHoy, bases.ultimo);
  if (salto === null || Math.abs(salto) > umbral) return { mes: null, anio: null };
  return { mes: variacionContra(precioHoy, bases.mes), anio: variacionContra(precioHoy, bases.anio) };
}

export type Rendimientos = { semana: number | null; mes: number | null; tresMeses: number | null; enElAnio: number | null; unAnio: number | null; cincoAnios: number | null };

/** Rendimiento a 1 semana, 1 mes, 3 meses, en el año (desde el último cierre del año anterior), 1 año y 5 años. */
export function rendimientos(serie: { fecha: FechaISO; cierre: number }[], hoy: FechaISO): Rendimientos {
  const anio = Number(hoy.slice(0, 4));
  return {
    semana: variacionDesde(serie, sumarDias(hoy, -7)),
    mes: variacionDesde(serie, sumarDias(hoy, -30)),
    tresMeses: variacionDesde(serie, sumarDias(hoy, -91)),
    enElAnio: variacionDesde(serie, `${anio - 1}-12-31`),
    unAnio: variacionDesde(serie, sumarDias(hoy, -365)),
    cincoAnios: variacionDesde(serie, sumarDias(hoy, -1826)),
  };
}

/**
 * Mínimo y máximo intradiario desde una fecha (por ejemplo, 52 semanas). La historia llega hasta la rueda anterior: con
 * `precioHoy`, un mínimo o un máximo de hoy también cuenta.
 */
export function rango(serie: Vela[], desde: FechaISO, precioHoy: number | null = null): { minimo: number; maximo: number } | null {
  const tramo = serie.filter((v) => v.fecha >= desde);
  if (tramo.length === 0) return null;
  const hoy = precioHoy && precioHoy > 0 ? [precioHoy] : [];
  return { minimo: Math.min(...tramo.map((v) => v.minimo || v.cierre), ...hoy), maximo: Math.max(...tramo.map((v) => v.maximo || v.cierre), ...hoy) };
}

/**
 * Volatilidad anual: desvío estándar (muestral) de los rendimientos logarítmicos diarios de las últimas `ruedas`,
 * por la raíz de las ruedas de un año (252 en la bolsa; 365 en cripto, que opera todos los días). Necesita al menos 20.
 */
export function volatilidadAnual(serie: { cierre: number }[], ruedas = RUEDAS_POR_ANIO, porAnio = RUEDAS_POR_ANIO): number | null {
  const tramo = serie.slice(-(ruedas + 1)).filter((p) => p.cierre > 0);
  if (tramo.length < 21) return null;
  const r = tramo.slice(1).map((p, i) => d(p.cierre).div(tramo[i]!.cierre).ln());
  const media = r.reduce((s, x) => s.plus(x), d(0)).div(r.length);
  const varianza = r.reduce((s, x) => s.plus(x.minus(media).pow(2)), d(0)).div(r.length - 1);
  return varianza.sqrt().mul(d(porAnio).sqrt()).toNumber();
}

/** Máxima caída desde un pico hasta el piso siguiente (con sus fechas), desde una fecha. null si nunca bajó. */
export function maximaCaida(serie: { fecha: FechaISO; cierre: number }[], desde: FechaISO): { caida: number; pico: FechaISO; piso: FechaISO } | null {
  const tramo = serie.filter((p) => p.fecha >= desde && p.cierre > 0);
  let pico = tramo[0];
  let peor: { caida: number; pico: FechaISO; piso: FechaISO } | null = null;
  for (const p of tramo) {
    if (!pico || p.cierre > pico.cierre) pico = p;
    const caida = d(p.cierre).div(pico.cierre).minus(1).toNumber();
    if (caida < 0 && (!peor || caida < peor.caida)) peor = { caida, pico: pico.fecha, piso: p.fecha };
  }
  return peor;
}

/** La serie en dólares: cada cierre dividido por el MEP de esa fecha (o el último anterior). Sin MEP previo, se saltea. */
export function enDolares(serie: { fecha: FechaISO; cierre: number }[], mep: { fecha: FechaISO; valor: number }[]): { fecha: FechaISO; cierre: number }[] {
  const ordenado = [...mep].filter((m) => m.valor > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const salida: { fecha: FechaISO; cierre: number }[] = [];
  let j = -1;
  for (const p of serie) {
    while (j + 1 < ordenado.length && ordenado[j + 1]!.fecha <= p.fecha) j++;
    if (j < 0) continue;
    salida.push({ fecha: p.fecha, cierre: d(p.cierre).div(ordenado[j]!.valor).toNumber() });
  }
  return salida;
}

/** Cuánto más caro (positivo) o barato (negativo) es el dólar implícito de un CEDEAR contra el MEP: implícito / MEP − 1. */
export function primaContraMep(implicito: Num, mep: Num): number | null {
  if (d(mep).lte(0) || d(implicito).lte(0)) return null;
  return d(implicito).div(mep).minus(1).toNumber();
}

/** Desde qué diferencia con el MEP vale la pena avisar: por debajo, el dólar implícito es casi el mismo que el MEP. */
export const UMBRAL_AVISO_IMPLICITO = 0.02;

/**
 * ¿El dólar implícito de los CEDEARs se separó del MEP lo suficiente como para avisar? "caro": comprar CEDEARs en pesos
 * sale más caro que el MEP; "barato": sale más barato; "normal": la diferencia es chica (menos del 2 %).
 */
export function estadoDolarImplicito(prima: number | null): "caro" | "barato" | "normal" | null {
  if (prima === null || !Number.isFinite(prima)) return null;
  if (prima >= UMBRAL_AVISO_IMPLICITO) return "caro";
  if (prima <= -UMBRAL_AVISO_IMPLICITO) return "barato";
  return "normal";
}

/** La serie en pesos: cada cierre en dólares por el dólar de esa fecha (o el último anterior). Sin dólar previo, se saltea. */
export function aPesos(serie: { fecha: FechaISO; cierre: number }[], dolar: { fecha: FechaISO; valor: number }[]): { fecha: FechaISO; cierre: number }[] {
  const ordenado = [...dolar].filter((m) => m.valor > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const salida: { fecha: FechaISO; cierre: number }[] = [];
  let j = -1;
  for (const p of serie) {
    while (j + 1 < ordenado.length && ordenado[j + 1]!.fecha <= p.fecha) j++;
    if (j < 0) continue;
    salida.push({ fecha: p.fecha, cierre: d(p.cierre).mul(ordenado[j]!.valor).toNumber() });
  }
  return salida;
}

/**
 * Inflación esperada entre dos fechas con las expectativas mensuales del REM: cada mes pesa por los días del período que
 * caen en él, Π (1 + π_mes)^(días en el mes / días del mes) − 1. Para meses después del último dato, repite el último.
 */
export function inflacionEsperadaHasta(mensual: { mes: string; valor: number }[], desde: FechaISO, hasta: FechaISO): number | null {
  const ordenado = [...mensual].sort((a, b) => a.mes.localeCompare(b.mes));
  if (ordenado.length === 0 || hasta <= desde) return null;
  let factor = UNO;
  let fecha = desde;
  while (fecha < hasta) {
    const mes = fecha.slice(0, 7);
    const [y, m] = mes.split("-").map(Number);
    const diasDelMes = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
    const finDeMes = sumarDias(`${mes}-01`, diasDelMes);
    const corte = finDeMes < hasta ? finDeMes : hasta;
    const dias = diasEntre(fecha, corte);
    const pi = ordenado.find((x) => x.mes === mes)?.valor ?? (mes > ordenado.at(-1)!.mes ? ordenado.at(-1)!.valor : null);
    if (pi === null) return null;
    factor = factor.mul(UNO.plus(pi).pow(d(dias).div(diasDelMes)));
    fecha = corte;
  }
  return factor.minus(1).toNumber();
}

export type ResumenBono = {
  /** Pagos por año (2 = semestral). */
  pagosPorAnio: number;
  /** Tasa del cupón vigente a la fecha y la máxima que llega a pagar (step-up). */
  tasaHoy: number;
  tasaMaxima: number;
  /** Cuotas de amortización que faltan y desde cuándo. */
  cuotasRestantes: number;
  proximaAmortizacion: FechaISO | null;
  vencimiento: FechaISO;
};

/** Lo que hay que saber de un bono para describirlo en una línea, sacado de su cronograma. */
export function resumenBono(def: DefinicionBono, hoy: FechaISO): ResumenBono {
  const vigente = [...def.cupones].filter((c) => c.desde <= hoy).at(-1) ?? def.cupones[0]!;
  const amortizaciones = Object.keys(def.amortizaciones).filter((f) => f > hoy && (def.amortizaciones[f] ?? 0) > 0).sort();
  return {
    pagosPorAnio: def.frecuencia,
    tasaHoy: vigente.tasaAnual,
    tasaMaxima: Math.max(...def.cupones.map((c) => c.tasaAnual)),
    cuotasRestantes: amortizaciones.length,
    proximaAmortizacion: amortizaciones[0] ?? null,
    vencimiento: def.pagos.at(-1)!,
  };
}

/**
 * Pasa velas a otra moneda con el tipo de cambio de cada día (o de cada momento): apertura, máximo, mínimo y
 * cierre se dividen (pesos → dólares) o se multiplican (dólares → pesos) por el último valor del dólar a esa fecha.
 * Las fechas pueden ser días ("2026-11-18") o fecha y hora ISO, siempre que las dos series usen el mismo formato.
 */
export function velasEnOtraMoneda(velas: Vela[], dolar: { fecha: string; valor: number }[], operacion: "dividir" | "multiplicar"): Vela[] {
  const ordenado = [...dolar].filter((m) => m.valor > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const salida: Vela[] = [];
  let j = -1;
  for (const v of velas) {
    while (j + 1 < ordenado.length && ordenado[j + 1]!.fecha <= v.fecha) j++;
    if (j < 0) continue;
    const tc = d(ordenado[j]!.valor);
    const pasar = (x: number) => (operacion === "dividir" ? d(x).div(tc) : d(x).mul(tc)).toNumber();
    salida.push({ ...v, apertura: pasar(v.apertura), maximo: pasar(v.maximo), minimo: pasar(v.minimo), cierre: pasar(v.cierre) });
  }
  return salida;
}

/** Variación entre la primera apertura y el último cierre de un tramo de velas (fracción). null si no alcanza. */
export function variacionDeVelas(velas: Vela[]): number | null {
  if (velas.length < 2 || velas[0]!.apertura <= 0) return null;
  return d(velas.at(-1)!.cierre).div(velas[0]!.apertura).minus(1).toNumber();
}

/** Vela compacta para los gráficos: [fecha ISO (o fecha y hora), apertura, máximo, mínimo, cierre]. */
export type VelaCompacta = [string, number, number, number, number];

/** Velas del dominio → formato compacto del gráfico (lo que viaja al navegador). */
export function compactar(velas: Vela[]): VelaCompacta[] {
  return velas.map((v) => [v.fecha, v.apertura, v.maximo, v.minimo, v.cierre]);
}

export type AjusteRatio = {
  /** Desde qué índice de la serie es comparable (antes hay un salto que no es un cambio de ratio: se corta). */
  desde: number;
  /** Multiplicador para el precio de cada índice (1 después del último cambio de ratio). */
  factores: number[];
  /** Los cambios de ratio encontrados: fecha del primer precio nuevo y cuántas veces cambió (3 = cada CEDEAR nuevo vale un tercio). */
  cambios: { indice: number; veces: number }[];
};

/**
 * Ajusta los cambios de ratio y splits: un salto de más de 55 % en un día que da casi un número entero de veces (±5 %),
 * como 56.000 → 18.760 (3 veces) o 83.000 → 8.105 (10 veces), es un cambio de ratio. Los precios anteriores se dividen
 * (o multiplican) por ese entero exacto y la serie sigue siendo comparable. Un salto que no da entero no se puede
 * explicar: la serie se corta ahí, como `cortarEnSalto`.
 */
export function ajustarRatios(serie: { cierre: number }[], umbral = 0.55, tolerancia = 0.05): AjusteRatio {
  const factores = serie.map(() => 1);
  const cambios: AjusteRatio["cambios"] = [];
  let acumulado = d(1);
  for (let j = serie.length - 1; j >= 0; j--) {
    factores[j] = acumulado.toNumber();
    if (j === 0) break;
    const anterior = serie[j - 1]!.cierre;
    if (anterior <= 0) continue;
    const r = d(serie[j]!.cierre).div(anterior);
    if (r.lte(UNO.plus(umbral)) && r.gte(UNO.minus(umbral))) continue;
    const veces = r.lt(1) ? UNO.div(r) : r;
    const entero = Math.round(veces.toNumber());
    if (entero >= 2 && veces.div(entero).minus(1).abs().lte(tolerancia)) {
      // Bajó (cada unidad nueva vale menos): los precios de antes se dividen; subió: se multiplican.
      acumulado = acumulado.mul(r.lt(1) ? UNO.div(entero) : entero);
      cambios.push({ indice: j, veces: entero });
    } else {
      return { desde: j, factores, cambios };
    }
  }
  return { desde: 0, factores, cambios };
}

/** "Cada uno pasó a ser `nuevas / viejas`" desde `fecha` (la primera rueda con el precio nuevo): 10 y 1, o 15 y 4. */
export type Division = { fecha: FechaISO; nuevas: number; viejas: number };

/** ["2026-08-03", "10:1"] → { fecha, nuevas: 10, viejas: 1 }. */
export const aDivision = ([fecha, relacion]: [string, string]): Division => {
  const [nuevas, viejas] = relacion.split(":").map(Number);
  return { fecha, nuevas: nuevas!, viejas: viejas! };
};

/** Hasta cuántos días después de la fecha puede aparecer el precio nuevo, en un papel que opera poco. */
const DIAS_HASTA_OPERAR = 20;

/**
 * Los cierres de un papel en unidades de hoy, y cada vez que se dividió. Las `conocidas` valen siempre; si la fuente
 * todavía no las ajustó, el precio de antes se corrige con la relación exacta.
 *
 * Desde `detectarDesde` (cuando se armó la tabla), un salto que da un número claro es una división nueva. Con cuidado,
 * porque le cambia la cantidad a la persona:
 * - El papel tiene que venir operando. Uno que no opera repite un precio viejo durante meses, y cuando vuelve salta: entre
 *   2020 y 2026 eso pasó decenas de veces, y ninguna era una división.
 * - De 3 o más hacia abajo vale enseguida (una acción no cae 66 % en un día). A la mitad, o hacia arriba, recién cuatro
 *   ruedas después: puede ser un día roto de la fuente.
 * - Hasta 10: más arriba, con lo que se mueve el precio en el día, no se distingue 25 de 27.
 * Antes de cualquier otro salto de más de 55 %, la serie se corta.
 */
export function conDivisiones(cierres: { fecha: FechaISO; cierre: number }[], conocidas: Division[], detectarDesde: FechaISO): { serie: { fecha: FechaISO; cierre: number }[]; divisiones: Division[] } {
  const serie = sinDiasRotos(
    cierres.filter((p) => p.cierre > 0),
    (p) => p.cierre,
  );
  const cayo = (i: number) => serie[i - 1]!.cierre / serie[i]!.cierre;
  const divisiones = [...conocidas];

  // Cada división conocida, en la rueda en la que se ve; si no se ve en ninguna, la fuente ya la ajustó. (Un papel que casi
  // no opera puede juntar dos en la misma rueda.)
  const porRueda = new Map<number, { nuevas: number; viejas: number }>();
  for (const v of conocidas) {
    const desde = serie.findIndex((p) => p.fecha >= v.fecha);
    if (desde < 1) continue;
    let mejor = desde;
    const lejos = (i: number) => Math.abs(Math.log((cayo(i) * v.viejas) / v.nuevas));
    for (let i = desde + 1; i < serie.length && diasEntre(v.fecha, serie[i]!.fecha) <= DIAS_HASTA_OPERAR; i++) if (lejos(i) < lejos(mejor)) mejor = i;
    const otra = porRueda.get(mejor) ?? { nuevas: 1, viejas: 1 };
    porRueda.set(mejor, { nuevas: otra.nuevas * v.nuevas, viejas: otra.viejas * v.viejas });
  }
  const enLaFuente = new Map([...porRueda].filter(([i, v]) => Math.abs(Math.log((cayo(i) * v.viejas) / v.nuevas)) < Math.abs(Math.log(cayo(i)))));

  /** Las cinco ruedas de antes, con precios que cambian, y sin días en el medio. */
  const veniaOperando = (i: number) => i >= 5 && new Set(serie.slice(i - 5, i).map((p) => p.cierre)).size >= 4 && diasEntre(serie[i - 1]!.fecha, serie[i]!.fecha) <= 5;
  const nueva = (i: number): Division | null => {
    if (serie[i]!.fecha <= detectarDesde || !veniaOperando(i)) return null;
    const veces = Math.max(cayo(i), 1 / cayo(i));
    const asentado = serie.length - i > MAX_DIAS_ROTOS;
    const relacion = Math.round(veces);
    if (relacion < 2 || relacion > 10 || Math.abs(veces / relacion - 1) > (relacion === 2 ? 0.03 : 0.05)) return null;
    if (!asentado && (relacion === 2 || cayo(i) < 1)) return null;
    return { fecha: serie[i]!.fecha, nuevas: cayo(i) > 1 ? relacion : 1, viejas: cayo(i) > 1 ? 1 : relacion };
  };

  const salida: { fecha: FechaISO; cierre: number }[] = [];
  let factor = d(1);
  for (let i = serie.length - 1; i >= 0; i--) {
    salida.push({ fecha: serie[i]!.fecha, cierre: d(serie[i]!.cierre).mul(factor).toNumber() });
    if (i === 0) break;
    const conocida = enLaFuente.get(i);
    const v = conocida ?? nueva(i);
    if (v) {
      factor = factor.mul(v.viejas).div(v.nuevas);
      if (!conocida) divisiones.push(v as Division);
    } else if (cayo(i) > 1 / 0.45 || cayo(i) < 1 / 1.55) break;
  }
  return { serie: salida.reverse(), divisiones: divisiones.sort((a, b) => a.fecha.localeCompare(b.fecha)) };
}
