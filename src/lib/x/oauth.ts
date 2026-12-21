import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * La parte pura de la conexión con X (OAuth 2.0 con PKCE, docs.x.com → Authentication → OAuth 2.0): armar el link
 * para autorizar, leer la respuesta de tokens y traducir los errores de X. Sin red. El texto del post está en texto.ts.
 */

export const AUTORIZAR = "https://x.com/i/oauth2/authorize";
export const TOKEN = "https://api.x.com/2/oauth2/token";
export const REVOCAR = "https://api.x.com/2/oauth2/revoke";
export const API = "https://api.x.com/2";

/** Publicar y leer la cuenta propia. `offline.access` da el refresh token: sin él, la conexión dura 2 horas. */
export const SCOPES = ["tweet.read", "tweet.write", "users.read", "offline.access"] as const;

/** El token se renueva 5 minutos antes de que venza, para no usarlo justo cuando X lo da por vencido. */
const MARGEN_S = 300;

const base64url = (b: Buffer) => b.toString("base64url");

export const challengeDe = (verifier: string) => base64url(createHash("sha256").update(verifier).digest());

/** Lo que se genera al empezar: el `state` (contra pedidos falsos) y el par PKCE. Solo caracteres de base64url. */
export function crearPkce(): { state: string; verifier: string; challenge: string } {
  const verifier = base64url(randomBytes(48));
  return { state: base64url(randomBytes(24)), verifier, challenge: challengeDe(verifier) };
}

export function urlDeAutorizacion(p: { clientId: string; redirectUri: string; state: string; challenge: string }): string {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: p.clientId,
    redirect_uri: p.redirectUri,
    scope: SCOPES.join(" "),
    state: p.state,
    code_challenge: p.challenge,
    code_challenge_method: "S256",
  });
  // X pide los espacios del scope como %20; URLSearchParams los escribe como + (y un + de verdad, como %2B).
  return `${AUTORIZAR}?${q.toString().replace(/\+/g, "%20")}`;
}

/** La cookie que acompaña el viaje a X y vuelta: `state.verifier`. Ninguno de los dos tiene puntos. */
export const empaquetarCookie = (state: string, verifier: string) => `${state}.${verifier}`;

export function desempaquetarCookie(valor: string | undefined): { state: string; verifier: string } | null {
  const [, state, verifier] = valor?.match(/^([\w-]{16,128})\.([\w-]{43,128})$/) ?? [];
  return state && verifier ? { state, verifier } : null;
}

export function mismoState(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const respuestaToken = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).optional(),
  expires_in: z.number().positive(),
});

export type Tokens = { access: string; refresh: string; vence: Date };

/** Los tokens de una respuesta de X. Si X no manda un refresh token nuevo, sigue valiendo el anterior. */
export function tokensDe(json: unknown, ahora: Date, refreshAnterior?: string): Tokens | null {
  const r = respuestaToken.safeParse(json);
  if (!r.success) return null;
  const refresh = r.data.refresh_token ?? refreshAnterior;
  if (!refresh) return null;
  const segundos = Math.max(r.data.expires_in - MARGEN_S, 0);
  return { access: r.data.access_token, refresh, vence: new Date(ahora.getTime() + segundos * 1000) };
}

/** La lista de mails del equipo (ADMIN_EMAILS, separados por coma), en minúscula. */
export const listaDeEmails = (texto: string | undefined) =>
  (texto ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

const problema = z.object({ type: z.string().optional(), title: z.string().optional(), detail: z.string().optional() }).passthrough();

/** Un error de la API de X, en palabras para el equipo. */
export function mensajeDeX(status: number, cuerpo: unknown): string {
  const p = problema.safeParse(cuerpo);
  const detalle = p.success ? (p.data.detail ?? p.data.title ?? "") : "";
  const tipo = p.success ? (p.data.type ?? "") : "";
  if (status === 401) return "La conexión con X venció o se revocó. Volvé a conectar la cuenta.";
  if (status === 402 || tipo.includes("credits-depleted")) return "La API de X no tiene crédito. Cargalo en console.x.com → Facturación → Créditos.";
  if (status === 403 && /duplicate/i.test(detalle)) return "X no deja publicar dos veces el mismo texto.";
  if (status === 429) return "X frenó los pedidos por un rato. Probá de nuevo en unos minutos.";
  return `X respondió ${status}${detalle ? `: ${detalle}` : ""}.`;
}
