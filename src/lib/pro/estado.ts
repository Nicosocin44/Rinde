/**
 * Quién tiene Pro y cómo se traduce lo que dice Mercado Pago a nuestra tabla `suscripciones`. Puro, sin IO:
 * lo usan el servidor (al sincronizar) y el navegador (para mostrar el estado).
 */

export type EstadoSuscripcion = "pendiente" | "activa" | "pausada" | "cancelada";

export type Suscripcion = {
  origen: "mercadopago" | "codigo";
  estado: EstadoSuscripcion;
  /** ISO. Null solo con un código sin vencimiento. */
  vence: string | null;
  mp_preapproval_id: string | null;
  codigo: string | null;
};

/** Lo que nos importa de una suscripción (preapproval) de Mercado Pago. */
export type Preapproval = {
  id: string;
  status: "pending" | "authorized" | "paused" | "cancelled";
  /** ID del usuario de Rinde (lo mandamos al crearla). */
  external_reference: string | null;
  next_payment_date: string | null;
};

/**
 * Si al cargar hay que preguntarle a la base por Pro: está en su cuenta, no eligió Simple y al navegador le falta la copia
 * de Pro (o venció), por ejemplo porque lo pagó desde el celular. Si no tiene Pro, se vuelve a preguntar recién al otro día.
 */
export function hayQuePreguntarPro(x: { modoElegido: string | null; haySesion: boolean; copiaVigente: boolean; sinProHacePoco: boolean }): boolean {
  return x.haySesion && x.modoElegido !== "simple" && !x.copiaVigente && !x.sinProHacePoco;
}

export function esPro(s: Suscripcion | null | undefined, ahora: Date = new Date()): boolean {
  if (!s || s.estado === "pendiente") return false;
  if (s.vence === null) return s.origen === "codigo";
  return new Date(s.vence).getTime() > ahora.getTime();
}

const DIA = 86_400_000;

/**
 * La fila nueva para un usuario a partir de una suscripción de Mercado Pago, o null si no hay que tocar nada.
 * - autorizada: Pro hasta la próxima fecha de cobro, más unos días de gracia;
 * - pausada o cancelada: conserva los días ya pagados (no se extienden);
 * - pendiente (todavía no pagó): no da Pro.
 * Una suscripción vieja o sin pagar nunca pisa un Pro vigente de otra suscripción o de un código.
 */
export function sincronizar(existente: Suscripcion | null, mp: Preapproval, diasDeGracia: number, ahora: Date = new Date()): Suscripcion | null {
  const misma = existente?.origen === "mercadopago" && existente.mp_preapproval_id === mp.id;
  const vigente = esPro(existente, ahora);

  if (mp.status === "authorized") {
    const base = mp.next_payment_date ? new Date(mp.next_payment_date).getTime() : ahora.getTime() + 30 * DIA;
    let vence = base + diasDeGracia * DIA;
    // Si venía con días de un código, no los pierde.
    if (existente && vigente && existente.vence && !misma) vence = Math.max(vence, new Date(existente.vence).getTime());
    if (existente && vigente && existente.vence === null) return null; // Pro para siempre: no hace falta cobrarle.
    const fila: Suscripcion = { origen: "mercadopago", estado: "activa", vence: new Date(vence).toISOString(), mp_preapproval_id: mp.id, codigo: null };
    return igual(existente, fila) ? null : fila;
  }

  if (!misma && vigente) return null;

  const estado: EstadoSuscripcion = mp.status === "paused" ? "pausada" : mp.status === "cancelled" ? "cancelada" : "pendiente";
  const vence = misma && existente.vence ? existente.vence : ahora.toISOString();
  const fila: Suscripcion = { origen: "mercadopago", estado, vence: estado === "pendiente" ? ahora.toISOString() : vence, mp_preapproval_id: mp.id, codigo: null };
  if (misma && estado === "pendiente" && existente.estado !== "pendiente") return null; // No retrocede.
  return igual(existente, fila) ? null : fila;
}

function igual(a: Suscripcion | null, b: Suscripcion): boolean {
  return !!a && a.origen === b.origen && a.estado === b.estado && a.vence === b.vence && a.mp_preapproval_id === b.mp_preapproval_id && a.codigo === b.codigo;
}

/** Los códigos se escriben como RINDE-XXXX-XXXX; acepta minúsculas, espacios y sin guiones. */
export function normalizarCodigo(texto: string): string {
  const limpio = texto.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const resto = limpio.startsWith("RINDE") ? limpio.slice(5) : limpio;
  if (resto.length !== 8) return texto.trim().toUpperCase();
  return `RINDE-${resto.slice(0, 4)}-${resto.slice(4)}`;
}

/** Mensaje para humanos a partir del error de `canjear_codigo`. */
export function mensajeCanje(error: { message?: string } | null): string {
  const m = error?.message ?? "";
  if (m.includes("codigo_invalido")) return "Ese código no existe o ya no está activo. Revisá que esté bien escrito.";
  if (m.includes("codigo_ya_usado")) return "Ya canjeaste este código en tu cuenta.";
  if (m.includes("codigo_agotado")) return "Este código ya se usó todas las veces que permitía.";
  if (m.includes("ya_tenes_pro")) return "Ya tenés Pro activo, no hace falta el código.";
  return "No pudimos canjear el código. Probá de nuevo en un rato.";
}
