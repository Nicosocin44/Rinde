import { z } from "zod";

/**
 * La parte pura de la conexión con Instagram (Business Login for Instagram, developers.facebook.com → Instagram
 * Platform): armar el link para autorizar, leer los tokens y la cuenta, revisar el texto del post y traducir los
 * errores. Sin red.
 */

export const AUTORIZAR = "https://www.instagram.com/oauth/authorize";
export const TOKEN = "https://api.instagram.com/oauth/access_token";
export const GRAPH = "https://graph.instagram.com";
export const VERSION = "v27.0";

/** Leer la cuenta y publicar. Sin pedir mensajes ni comentarios. */
export const SCOPES = ["instagram_business_basic", "instagram_business_content_publish"] as const;

const DIA = 86_400_000;
/** El token dura 60 días. Se renueva cuando le quedan menos de 45, así una semana sin la tarea programada no lo deja vencer. */
const RENOVAR_CON_MENOS_DE = 45 * DIA;

export const CAPTION_MAXIMO = 2200;
const HASHTAGS_MAXIMO = 30;
const MENCIONES_MAXIMO = 20;

export function urlDeAutorizacion(p: { appId: string; redirectUri: string; state: string }): string {
  const q = new URLSearchParams({ client_id: p.appId, redirect_uri: p.redirectUri, response_type: "code", scope: SCOPES.join(","), state: p.state });
  return `${AUTORIZAR}?${q.toString()}`;
}

/** Instagram agrega `#_` al final del código: no es parte de él. */
export const limpiarCodigo = (code: string) => code.replace(/#_$/, "");

/** La cookie que acompaña el viaje a Instagram y vuelta: solo el `state`. */
export const stateDeCookie = (valor: string | undefined) => (valor && /^[\w-]{16,128}$/.test(valor) ? valor : null);

/** Algunas respuestas vienen envueltas en `{ data: [ … ] }` y otras no: se toma la primera fila. */
function fila(json: unknown): unknown {
  if (json && typeof json === "object" && "data" in json && Array.isArray((json as { data: unknown }).data)) return (json as { data: unknown[] }).data[0];
  return json;
}

const id = z.union([z.string().min(1), z.number()]).transform(String);
const tokenCorto = z.object({ access_token: z.string().min(1), user_id: id });
const tokenLargo = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() });
const cuenta = z.object({ user_id: id, username: z.string().min(1) });

/** El token de una hora que da Instagram al cambiar el código. */
export function tokenCortoDe(json: unknown): string | null {
  const r = tokenCorto.safeParse(fila(json));
  return r.success ? r.data.access_token : null;
}

/** El token de 60 días (al cambiar el corto o al renovarlo), con su vencimiento. */
export function tokenLargoDe(json: unknown, ahora: Date): { access: string; vence: Date } | null {
  const r = tokenLargo.safeParse(json);
  return r.success ? { access: r.data.access_token, vence: new Date(ahora.getTime() + r.data.expires_in * 1000) } : null;
}

/** La cuenta del token (GET /me?fields=user_id,username). `user_id` es el id de la cuenta profesional, el que pide /media. */
export function cuentaDe(json: unknown): { igUserId: string; usuario: string } | null {
  const r = cuenta.safeParse(fila(json));
  return r.success ? { igUserId: r.data.user_id, usuario: r.data.username } : null;
}

/** Instagram solo deja renovar un token que tenga más de 24 horas y que no haya vencido. */
export function hayQueRenovar(vence: Date, actualizada: Date, ahora: Date): boolean {
  const queda = vence.getTime() - ahora.getTime();
  return queda > 0 && queda < RENOVAR_CON_MENOS_DE && ahora.getTime() - actualizada.getTime() >= DIA;
}

export function revisarCaption(texto: unknown): { ok: true; texto: string } | { ok: false; error: string } {
  const t = typeof texto === "string" ? texto.trim() : "";
  if (!t) return { ok: false, error: "Escribí el texto del post." };
  const largo = [...t].length;
  if (largo > CAPTION_MAXIMO) return { ok: false, error: `Tiene ${largo} caracteres: Instagram acepta hasta ${CAPTION_MAXIMO}.` };
  const hashtags = t.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  if (hashtags > HASHTAGS_MAXIMO) return { ok: false, error: `Tiene ${hashtags} hashtags: Instagram acepta hasta ${HASHTAGS_MAXIMO}.` };
  const menciones = t.match(/(^|[^\w.])@[\w.]+/g)?.length ?? 0;
  if (menciones > MENCIONES_MAXIMO) return { ok: false, error: `Menciona ${menciones} cuentas: Instagram acepta hasta ${MENCIONES_MAXIMO}.` };
  return { ok: true, texto: t };
}

const errorGraph = z.object({
  error: z.object({ message: z.string().optional(), code: z.number().optional(), error_subcode: z.number().optional(), error_user_msg: z.string().optional() }),
});
/** El cambio del código responde con otra forma: `{ error_type, code, error_message }`. */
const errorOAuth = z.object({ error_message: z.string() });

const POR_SUBCODIGO: Record<number, string> = {
  2207042: "Instagram no deja publicar más posts por hoy desde la API.",
  2207052: "Instagram no pudo bajar la imagen. Probá de nuevo en un rato.",
  2207027: "Instagram todavía está procesando la imagen. Probá de nuevo en un minuto.",
  2207009: "La imagen no tiene una proporción que Instagram acepte (entre 4:5 y 1,91:1).",
  2207004: "La imagen pesa más de 8 MB.",
  2207010: "El texto se pasa de 2.200 caracteres, 30 hashtags o 20 menciones.",
  2207050: "Instagram restringió la cuenta. Revisala en la app.",
  2207051: "Instagram frenó la publicación por spam. Revisá la cuenta en la app.",
};

/** Un error de la API de Instagram, en palabras para el equipo. */
export function mensajeDeInstagram(status: number, cuerpo: unknown): string {
  const g = errorGraph.safeParse(cuerpo);
  const e = g.success ? g.data.error : null;
  if (e?.code === 190 || status === 401) return "La conexión con Instagram venció o se revocó. Volvé a conectar la cuenta.";
  const porSubcodigo = e?.error_subcode ? POR_SUBCODIGO[e.error_subcode] : undefined;
  if (porSubcodigo) return porSubcodigo;
  const o = errorOAuth.safeParse(cuerpo);
  const detalle = e?.error_user_msg ?? e?.message ?? (o.success ? o.data.error_message : "");
  return `Instagram respondió ${status}${detalle ? `: ${detalle}` : ""}.`;
}
