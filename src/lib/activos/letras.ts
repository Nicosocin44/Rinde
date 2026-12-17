import type { EmisionLetra } from "@data/ar/licitaciones";
import type { FotoTasas } from "@data/historico/tasas/tipos";
import { cambioDePrecio, cobroAlVencimiento, d, diasEntre, esHabil, fechaLiquidacion, rendimientoLecap, sumarDias, sumarHabiles, temDeLicitacion } from "@/lib/calculos";
import type { Lecap } from "@/lib/data/types";
import { fechaCorta, fechaLarga, nombreMes, numero, pesos, porcentaje } from "@/lib/format";
import type { Pregunta } from "./preguntas";

/**
 * Lo propio de cada LECAP y BONCAP para su ficha: cómo cambió su tasa, cómo la colocó el Tesoro y las preguntas que hace la
 * gente, contestadas con sus números de hoy. Puro: recibe los datos y devuelve filas y textos. Es información, no consejo.
 */

type Feriados = ReadonlySet<string>;

const esLetra = (l: Pick<Lecap, "tipo">) => l.tipo === "LECAP";
/** "la S29E7" (letra) o "el T15E7" (bono). */
export const conArticulo = (l: Pick<Lecap, "tipo" | "ticker">) => `${esLetra(l) ? "la" : "el"} ${l.ticker}`;

/** La diferencia entre dos tasas, en puntos redondeados a un decimal (0,7), para que lo escrito cierre con lo que se ve. */
const enPuntos = (a: number, b: number) => Math.round((Number((a * 100).toFixed(1)) - Number((b * 100).toFixed(1))) * 10) / 10;
export const masOMenos = (p: number) => `${numero(Math.abs(p), 1)} ${Math.abs(p) === 1 ? "punto" : "puntos"} ${p > 0 ? "más" : "menos"}`;

// ───────────────────────── Cómo cambió su tasa ─────────────────────────

export type RuedaLetra = { fecha: string; precio: number; tea: number };

/**
 * Los cierres que guardamos de una letra, y hoy al final, con la TEA recalculada con su valor final: la que publica la
 * fuente viene mal los primeros días de una letra nueva (la S16F7 figuró con 0,4 %).
 *
 * Solo van las ruedas que se liquidan al día siguiente. Un viernes o la víspera de un feriado se paga varios días después, y
 * la misma letra da de 1 a 3 puntos más sin que su tasa haya cambiado: mezcladas, parecerían subas y bajas.
 */
export function ruedasDeLetra(historial: Record<string, FotoTasas>, l: Pick<Lecap, "ticker" | "vf" | "vencimiento" | "precio">, hoy: string, feriados: Feriados): RuedaLetra[] {
  const precios = Object.keys(historial)
    .filter((fecha) => fecha < hoy)
    .sort()
    .map((fecha) => ({ fecha, precio: historial[fecha]!.letras[l.ticker]?.precio }));
  return [...precios, { fecha: hoy, precio: l.precio }].flatMap(({ fecha, precio }) => {
    const liquidacion = fechaLiquidacion(fecha, "24hs", feriados);
    if (!precio || !esHabil(fecha, feriados) || diasEntre(fecha, liquidacion) !== 1) return [];
    const r = rendimientoLecap(l.vf, precio, diasEntre(liquidacion, l.vencimiento));
    return r ? [{ fecha, precio, tea: r.tea.toNumber() }] : [];
  });
}

/** Cuántas ruedas hacen falta para contar cómo cambió. */
const MINIMO_RUEDAS = 5;
/** A cuántos días de la última se busca cada fila de la tabla, y cuánto tienen que separarse. */
const SALTOS = [7, 14, 30, 90, 180];
const SEPARACION = 5;

/** Las filas de la tabla, de la más vieja a la última: el primer día guardado, hace un mes, dos semanas, una semana. */
export function ruedasParaMostrar(ruedas: RuedaLetra[], cuantas = 5): RuedaLetra[] {
  const ultima = ruedas.at(-1);
  if (!ultima || ruedas.length < MINIMO_RUEDAS) return [];
  const filas = [ultima];
  for (const r of [...SALTOS.map((dias) => ruedas.findLast((x) => x.fecha <= sumarDias(ultima.fecha, -dias))), ruedas[0]]) {
    if (r && filas.length < cuantas && diasEntre(r.fecha, filas.at(-1)!.fecha) >= SEPARACION) filas.push(r);
  }
  return filas.reverse();
}

/** Qué pasó con la tasa entre la primera fila y la última, en dos o tres frases. */
export function resumenRuedas(filas: RuedaLetra[], ruedas: RuedaLetra[], hoy: string): string | null {
  const desde = filas[0];
  const hasta = filas.at(-1);
  if (!desde || !hasta || desde === hasta) return null;
  const cambio = enPuntos(hasta.tea, desde.tea);
  const precio = d(hasta.precio).div(desde.precio).minus(1).toNumber();
  const pico = ruedas.reduce((a, b) => (b.tea > a.tea ? b : a));
  const dia = fechaCorta(desde.fecha);
  return [
    `${hasta.fecha === hoy ? "Hoy rinde" : `El ${fechaCorta(hasta.fecha)} rendía`} ${porcentaje(hasta.tea, 1)} por año, ${cambio === 0 ? "lo mismo" : masOMenos(cambio)} que el ${dia}.`,
    ...(enPuntos(pico.tea, hasta.tea) >= 0.5 && pico !== desde ? [`Llegó a ${porcentaje(pico.tea, 1)} el ${fechaCorta(pico.fecha)}.`] : []),
    `En ese tiempo el precio pasó de ${pesos(desde.precio)} a ${pesos(hasta.precio)}: ${precio >= 0 ? `${porcentaje(precio, 1)} de ganancia para quien ya estaba adentro` : `${porcentaje(-precio, 1)} de pérdida para quien vendió, no para quien espera al vencimiento`}.`,
  ].join(" ");
}

// ───────────────────────── Cómo la colocó el Tesoro ─────────────────────────

export type FilaLicitacion = { fecha: string; precio: number; tem: number; millones: number; nueva: boolean };

export function filasLicitaciones(e: EmisionLetra, l: Pick<Lecap, "vf" | "vencimiento">): FilaLicitacion[] {
  return e.licitaciones.map((x, i) => ({
    fecha: x.fecha,
    precio: x.precio,
    tem: i === 0 ? e.tem : temDeLicitacion(l.vf, x.precio, x.liquidacion, l.vencimiento).toNumber(),
    millones: x.millones,
    nueva: i === 0,
  }));
}

/** Millones de pesos → "$ 2,38 billones" o "$ 384 mil millones". */
export const montoColocado = (millones: number) => (millones >= 1_000_000 ? `$ ${numero(millones / 1_000_000, 2)} billones` : `$ ${numero(millones / 1_000, 0)} mil millones`);

const VECES = ["", "una vez", "dos veces", "tres veces", "cuatro veces", "cinco veces"];

export function resumenLicitaciones(e: EmisionLetra, l: Lecap): string {
  const lo = esLetra(l) ? "la" : "lo";
  const reaperturas = e.licitaciones.length - 1;
  const salio = `El Tesoro ${lo} emitió el ${fechaCorta(e.emision, true)} a $ 100 por cada 100 nominales, y desde ese día suma ${porcentaje(e.tem, 2)} por mes hasta llegar a ${pesos(l.vf)}.`;
  const despues = reaperturas === 0 || !e.completas ? "" : ` Después ${lo} volvió a ofrecer ${VECES[reaperturas] ?? `${reaperturas} veces`}.`;
  const hoy = Number((l.tem * 100).toFixed(2)) - Number((e.tem * 100).toFixed(2));
  const compara =
    Math.abs(hoy) < 0.005
      ? ` Hoy en el mercado rinde eso mismo.`
      : ` Comprándo${lo} hoy en el mercado te llevás ${porcentaje(l.tem, 2)} por mes: ${hoy > 0 ? "más" : "menos"} que quienes entraron el primer día.`;
  return `${salio}${despues}${compara}`;
}

// ───────────────────────── Las preguntas ─────────────────────────

const PUNTOS_PRUEBA = 0.05;
const MONTO_EJEMPLO = 1_000_000;

export function preguntasLetra(l: Lecap, vigentes: Lecap[], feriados: Feriados): Pregunta[] {
  const lo = esLetra(l) ? "la" : "lo";
  return [
    { pregunta: `¿Qué es ${conArticulo(l)}?`, respuesta: queEs(l) },
    { pregunta: "¿Cuánto paga y qué día?", respuesta: cuantoPaga(l, feriados) },
    { pregunta: `¿Qué pasa si ${lo} vendo antes?`, respuesta: siVendoAntes(l, vigentes) },
    { pregunta: "¿Y una más corta o más larga?", respuesta: cortaOLarga(l, vigentes) },
  ];
}

function queEs(l: Lecap): string {
  const [, dia = "", letra = "", anio = ""] = /^[ST](\d{2})([A-Z])(\d)$/.exec(l.ticker) ?? [];
  const codigo = `El nombre dice cuándo vence: ${Number(dia)} es el día, ${letra} es ${nombreMes(l.vencimiento)} y ${anio} es ${l.vencimiento.slice(0, 4)}`;
  return esLetra(l)
    ? `Una LECAP, una letra del Tesoro: le prestás pesos al Estado a tasa fija y cobrás todo junto al final, sin pagos en el camino. ${codigo}. La S es de las letras; los bonos llevan T.`
    : `Un BONCAP, un bono del Tesoro que funciona igual que una LECAP: tasa fija en pesos y un solo pago al final. Es bono porque se emitió a más de un año. ${codigo}. La T es de los bonos; las letras llevan S.`;
}

function cuantoPaga(l: Lecap, feriados: Feriados): string {
  const c = cobroAlVencimiento(MONTO_EJEMPLO, l.precio, l.vf);
  const anio = l.vencimiento.slice(0, 4);
  const dia = fechaLarga(l.vencimiento);
  const cuando = `el ${dia.charAt(0).toLowerCase()}${dia.slice(1)} de ${anio}`;
  const corrido = esHabil(l.vencimiento, feriados) ? "" : ` Como ese día no es hábil, se acredita el ${fechaCorta(sumarHabiles(l.vencimiento, 0, feriados))}.`;
  return `${pesos(l.vf)} por cada 100 nominales, en un solo pago, ${cuando}.${corrido} Con ${pesos(MONTO_EJEMPLO)} de hoy comprás ${numero(c.nominales.toNumber(), 0)} nominales y ese día cobrás ${pesos(c.cobro.toNumber())}, antes de la comisión del broker.`;
}

function siVendoAntes(l: Lecap, vigentes: Lecap[]): string {
  const baja = cambioDePrecio(l.tea, l.dias, PUNTOS_PRUEBA).toNumber();
  const sube = cambioDePrecio(l.tea, l.dias, -PUNTOS_PRUEBA).toNumber();
  // Cuántos días de intereses cubren esa baja.
  const porDia = d(1).plus(l.tea).pow(d(1).div(365)).minus(1);
  const dias = Math.max(1, Math.round(d(-baja).div(porDia).toNumber()));
  const porPlazo = [...vigentes].sort((a, b) => a.dias - b.dias);
  const lugar = porPlazo.findIndex((x) => x.ticker === l.ticker) / Math.max(1, porPlazo.length - 1);
  const cuanto = lugar <= 0.34 ? "Le queda poco, así que el precio se mueve poco" : lugar < 0.67 ? "Está a mitad de camino entre las cortas y las largas" : "Es de las largas, las que más se mueven";
  return `Cobrás el precio de ese día, que puede ser mayor o menor. ${cuanto}: si mañana su tasa subiera 5 puntos, bajaría ${porcentaje(-baja, 1)}, lo que rinde en ${dias === 1 ? "un día" : `${dias} días`}; si bajara 5 puntos, subiría ${porcentaje(sube, 1)}.`;
}

function cortaOLarga(l: Lecap, vigentes: Lecap[]): string {
  const otras = vigentes.filter((x) => x.ticker !== l.ticker).sort((a, b) => a.dias - b.dias);
  const antes = otras.findLast((x) => x.dias < l.dias);
  const despues = otras.find((x) => x.dias > l.dias);
  const frase = (x: Lecap) => {
    const dif = enPuntos(x.tea, l.tea);
    return `${conArticulo(x)}, que vence el ${fechaCorta(x.vencimiento, true)}, rinde ${porcentaje(x.tea, 1)} por año: ${dif === 0 ? "lo mismo" : masOMenos(dif)}`;
  };
  const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  if (antes && despues) return `${mayuscula(frase(antes))}. ${mayuscula(frase(despues))}.`;
  if (despues) return `Más corta no hay: es la primera en vencer. Si podés esperar un poco más, ${frase(despues)}.`;
  if (antes) return `Más larga no hay: es la última en vencer. Con menos espera, ${frase(antes)}.`;
  return "Hoy es la única que opera.";
}

// ───────────────────────── La curva ─────────────────────────

/** Cuánto paga de más o de menos contra la curva, en puntos (positivo = arriba de la línea). null si la curva no llega a su plazo. */
export function distanciaALaCurva(l: Pick<Lecap, "dias" | "tea">, ajuste: { dias: number; tea: number }[]): number | null {
  const i = ajuste.findIndex((p) => p.dias >= l.dias);
  const b = ajuste[i];
  if (!b) return null;
  const a = ajuste[i - 1];
  if (!a) return b.dias === l.dias ? enPuntos(l.tea, b.tea) : null;
  const tea = a.tea + ((b.tea - a.tea) * (l.dias - a.dias)) / (b.dias - a.dias);
  return enPuntos(l.tea, tea);
}
