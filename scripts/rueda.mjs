#!/usr/bin/env node
/**
 * A qué rueda corresponden los datos que guardan scripts/guardar-tasas.mjs y scripts/guardar-opciones.mjs.
 *
 * El trabajo de GitHub está programado después del cierre, pero GitHub lo larga con horas de demora, muchas veces pasada
 * la medianoche. Si cada foto se guardara con la fecha del momento en que corre, el cierre del jueves quedaría como del
 * viernes y el del viernes, como del sábado (y las opciones del viernes no se guardaban nunca). La foto lleva la fecha
 * de la rueda de la que salen los datos:
 *
 * - desde que abre el mercado (11:00 de Argentina), la de hoy;
 * - antes, la del día anterior (los datos todavía son los del cierre anterior);
 * - si ese día no hubo rueda (fin de semana o feriado), la última que hubo.
 *
 * Cuándo una foto reemplaza a otra: las opciones, con `debeGuardarFoto`; las tasas, parte por parte, con `combinarFoto`
 * (scripts/guardar-tasas.mjs).
 *
 * Sin dependencias: Node 20+. Corrido solo (`node scripts/rueda.mjs`), escribe la fecha de la rueda en dd/mm/aaaa,
 * para el mensaje del commit.
 */
import { pathToFileURL } from "node:url";

/** Hora de Argentina (UTC−3, sin horario de verano) en la que abre la rueda. */
export const HORA_APERTURA = 11;
/** Hora de Argentina desde la que el cierre del día ya está (la rueda termina a las 17:00; media hora de margen). */
export const HORA_CIERRE = 17.5;

const enArgentina = (ahora) => new Date(ahora.getTime() - 3 * 3_600_000);
const iso = (d) => d.toISOString().slice(0, 10);
const diaAntes = (fecha) => iso(new Date(Date.parse(`${fecha}T12:00:00Z`) - 86_400_000));
const hora = (ahora) => enArgentina(ahora).getUTCHours() + enArgentina(ahora).getUTCMinutes() / 60;
const esHabil = (fecha, feriados) => {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return dia !== 0 && dia !== 6 && !feriados.has(fecha);
};

/** La fecha (AAAA-MM-DD) del instante `ahora` en Argentina. */
export function fechaEnArgentina(ahora) {
  return iso(enArgentina(ahora));
}

/** La fecha (AAAA-MM-DD) de la rueda a la que corresponden los datos que se bajan en el instante `ahora`. */
export function fechaDeLaRueda(ahora, feriados = new Set()) {
  let fecha = fechaEnArgentina(ahora);
  if (hora(ahora) < HORA_APERTURA) fecha = diaAntes(fecha);
  while (!esHabil(fecha, feriados)) fecha = diaAntes(fecha);
  return fecha;
}

/** ¿La rueda de hoy está abierta (día hábil, entre la apertura y el cierre)? Entonces todavía no hay cierre del día. */
export function ruedaAbierta(ahora, feriados = new Set()) {
  return esHabil(fechaEnArgentina(ahora), feriados) && hora(ahora) >= HORA_APERTURA && hora(ahora) < HORA_CIERRE;
}

/**
 * ¿Se guarda la foto de `rueda` tomada en `ahora`? Si todavía no hay, sí. Si ya hay, solo una tomada el mismo día de la
 * rueda la reemplaza (la de después del cierre le gana a la de la rueda en curso). Una tomada después (la mañana
 * siguiente, el fin de semana) solo llena el hueco: para entonces las billeteras ya publican la tasa del día nuevo.
 */
export function debeGuardarFoto(yaHayFoto, ahora, rueda) {
  return !yaHayFoto || fechaEnArgentina(ahora) === rueda;
}

/** Feriados nacionales de este año y el anterior (ArgentinaDatos). Si no responde, solo cuentan los fines de semana. */
export async function cargarFeriados(ahora = new Date()) {
  const anio = new Date(ahora.getTime() - 3 * 3_600_000).getUTCFullYear();
  const pedidos = [anio - 1, anio].map(async (a) => {
    const r = await fetch(`https://api.argentinadatos.com/v1/feriados/${a}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`feriados ${a} respondió ${r.status}`);
    return (await r.json()).map((f) => f.fecha);
  });
  const resultados = await Promise.allSettled(pedidos);
  const fallas = resultados.filter((r) => r.status === "rejected");
  if (fallas.length > 0) console.warn(`Sin la lista de feriados (${fallas.map((f) => f.reason?.message).join("; ")}): solo se saltean los fines de semana.`);
  return new Set(resultados.flatMap((r) => (r.status === "fulfilled" ? r.value : [])));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fecha = fechaDeLaRueda(new Date(), await cargarFeriados());
  console.log(fecha.split("-").reverse().join("/"));
}
