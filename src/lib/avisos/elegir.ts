import type { Idea } from "@/lib/insights/reglas";

/**
 * Qué ideas de la cartera van por mail y cuándo. Puro, sin base ni red (lo usa proceso.ts).
 *
 * - Solo las que tienen algo para hacer: un vencimiento, algo que ya venció y sigue cargado, plata que rinde poco y
 *   cobros sin reinvertir. Las informativas (concentración, moneda, inflación, curva) quedan en Mi cartera.
 * - Como mucho un mail por semana. La excepción es un vencimiento: si se espera, llega tarde.
 * - Lo mismo no se repite antes de 30 días. Un vencimiento, nunca: pasa una sola vez.
 * - Si la persona ya tiene la alerta de vencimientos por mail, ese aviso no va: le llegaría dos veces.
 */

const DIA_MS = 86_400_000;
export const DIAS_ENTRE_MAILS = 7;
export const DIAS_PARA_REPETIR = 30;
export const MAXIMO_POR_MAIL = 3;

const AVISABLES: ReadonlySet<Idea["regla"]> = new Set(["vencimiento", "vencido", "liquidez", "sin_reinvertir"]);
const UNA_SOLA_VEZ: ReadonlySet<Idea["regla"]> = new Set(["vencimiento", "vencido"]);

/** Las ideas con algo para hacer (las que van por mail y al informe del domingo). */
export const accionables = (ideas: readonly Idea[]) => ideas.filter((i) => AVISABLES.has(i.regla));

/** Si un aviso ya mandado en `enviado` se puede volver a mandar. */
export function sePuedeRepetir(regla: Idea["regla"], enviado: string, ahora: Date): boolean {
  return !UNA_SOLA_VEZ.has(regla) && ahora.getTime() - Date.parse(enviado) >= DIAS_PARA_REPETIR * DIA_MS;
}

/** `enviados`: cada aviso ya mandado a esta persona y cuándo. Las ideas vienen en orden de importancia. */
export function elegirAvisos(ideas: readonly Idea[], enviados: ReadonlyMap<string, string>, ahora: Date, { alertaDeVencimiento = false } = {}): Idea[] {
  const nuevas = accionables(ideas).filter((i) => {
    if (alertaDeVencimiento && i.regla === "vencimiento") return false;
    const antes = enviados.get(i.id);
    return antes === undefined || sePuedeRepetir(i.regla, antes, ahora);
  });
  const ultimo = Math.max(-Infinity, ...[...enviados.values()].map((f) => Date.parse(f)));
  // Una hora de margen: la corrida no sale siempre en el mismo segundo.
  const pasoLaSemana = ahora.getTime() - ultimo >= DIAS_ENTRE_MAILS * DIA_MS - 3_600_000;
  return (pasoLaSemana ? nuevas : nuevas.filter((i) => i.regla === "vencimiento")).slice(0, MAXIMO_POR_MAIL);
}
