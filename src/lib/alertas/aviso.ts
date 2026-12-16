import type { Alerta, Resultado } from "./evaluar";

/**
 * Cuándo una alerta manda un mail. Puro, sin base ni red: lo usa la revisión del servidor (revision.ts).
 *
 * - Avisa cuando la alerta pasa a cumplirse (no cada vez que se revisa mientras sigue cumpliéndose).
 * - Como mucho un mail cada 12 horas por alerta: si el dólar va y viene alrededor del valor, no llega un mail por vuelta.
 * - Si la fuente no respondió, nada cambia: una caída no cuenta como "dejó de cumplirse".
 * - Si la persona cambia la alerta (otro valor, otro dólar), empieza de cero.
 */

export const ESPERA_ENTRE_MAILS_MS = 12 * 60 * 60 * 1000;

/** Lo guardado de la revisión anterior (tabla `alertas_envios`). */
export type EstadoAviso = { firma: string; cumplida: boolean | null; clave: string | null; avisada: string | null };

/** La alerta sin lo que cambia solo (la hora del último aviso en el sitio): si la firma cambia, la alerta es otra. */
export function firma(a: Alerta): string {
  const campos = Object.entries(a).filter(([k]) => k !== "ultimaVez");
  return JSON.stringify(Object.fromEntries(campos.sort(([x], [y]) => x.localeCompare(y))));
}

export type Decision = {
  avisar: boolean;
  /** El estado para guardar. `avisada` queda como estaba: la marca quien manda el mail, si lo manda. */
  estado: EstadoAviso;
  /** La alerta cambió desde la revisión anterior: se borra también la hora del último mail. */
  nueva: boolean;
};

export function decidir(a: Alerta, r: Resultado, antes: EstadoAviso | undefined, ahora: Date): Decision {
  const f = firma(a);
  const nueva = !antes || antes.firma !== f;
  const previo: EstadoAviso = nueva ? { firma: f, cumplida: null, clave: null, avisada: null } : antes;
  if (r.sinDato) return { avisar: false, estado: previo, nueva };
  const clave = r.cumplida ? (r.clave ?? "si") : null;
  const empiezaACumplirse = r.cumplida && (previo.cumplida !== true || previo.clave !== clave);
  const reciente = previo.avisada !== null && ahora.getTime() - Date.parse(previo.avisada) < ESPERA_ENTRE_MAILS_MS;
  return { avisar: empiezaACumplirse && !reciente, estado: { ...previo, cumplida: r.cumplida, clave }, nueva };
}
