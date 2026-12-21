import { site } from "@/config/site";
import { supabaseAdmin, usuarioDelPedido } from "@/lib/pro/servidor";
import { API, listaDeEmails, mensajeDeX, REVOCAR, TOKEN, tokensDe, type Tokens } from "./oauth";

/**
 * Lado servidor de la conexión con X: las credenciales de la app (Vercel), quién del equipo puede usarla, los tokens
 * guardados en `x_conexion` y las llamadas a la API. Nunca se importa desde el navegador.
 */

/** La cuenta de Rinde en X. Solo se guarda una conexión de esta cuenta. */
export const CUENTA = site.redes.x || "donderinde";
export const COOKIE = "rinde_x_oauth";
export const RUTA_COOKIE = "/api/x";
export const redirectUri = () => `${site.url}/api/x/callback`;

const TIEMPO = 10_000;

export class ErrorX extends Error {
  constructor(
    mensaje: string,
    readonly status = 502,
  ) {
    super(mensaje);
  }
}

function credenciales(): { id: string; secreto: string } | null {
  const id = process.env.X_CLIENT_ID;
  const secreto = process.env.X_CLIENT_SECRET;
  return id && secreto ? { id, secreto } : null;
}

export const xConfigurado = () => credenciales() !== null;
export const clientId = () => credenciales()?.id ?? "";

/** Si quien pide es del equipo: su sesión de Rinde tiene un mail de ADMIN_EMAILS. */
export async function delEquipo(req: Request): Promise<"si" | "no" | "sin-sesion"> {
  const usuario = await usuarioDelPedido(req).catch(() => null);
  if (!usuario) return "sin-sesion";
  return listaDeEmails(process.env.ADMIN_EMAILS).includes(usuario.email.toLowerCase()) ? "si" : "no";
}

async function pedirToken(cuerpo: Record<string, string>): Promise<{ status: number; json: unknown }> {
  const c = credenciales();
  if (!c) throw new ErrorX("Faltan X_CLIENT_ID y X_CLIENT_SECRET en el servidor.", 503);
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${c.id}:${c.secreto}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(cuerpo),
    signal: AbortSignal.timeout(TIEMPO),
    cache: "no-store",
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

/** Cambia el código que manda X a la vuelta por los tokens. El código vence a los 30 segundos. */
export async function canjearCodigo(code: string, verifier: string): Promise<Tokens> {
  const r = await pedirToken({ code, grant_type: "authorization_code", redirect_uri: redirectUri(), code_verifier: verifier });
  const tokens = r.status === 200 ? tokensDe(r.json, new Date()) : null;
  if (!tokens) throw new ErrorX(mensajeDeX(r.status, r.json));
  return tokens;
}

/** El @ de la cuenta que autorizó. Null si X no lo pudo decir (por ejemplo, sin crédito: leer cuesta US$ 0,01). */
export async function cuentaDelToken(access: string): Promise<string | null> {
  try {
    const res = await fetch(`${API}/users/me`, { headers: { Authorization: `Bearer ${access}` }, signal: AbortSignal.timeout(TIEMPO), cache: "no-store" });
    if (!res.ok) return null;
    const j = (await res.json()) as { data?: { username?: unknown } };
    return typeof j.data?.username === "string" ? j.data.username : null;
  } catch {
    return null;
  }
}

/** Revoca un token en X. Si falla no importa: igual se borra de la base. */
export async function revocar(token: string): Promise<void> {
  const c = credenciales();
  if (!c) return;
  await fetch(REVOCAR, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${c.id}:${c.secreto}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token }),
    signal: AbortSignal.timeout(TIEMPO),
  }).catch(() => undefined);
}

type Fila = { usuario: string | null; access_token: string; refresh_token: string; vence: string; conectada: string };

async function leerFila(): Promise<Fila | null> {
  const { data, error } = await supabaseAdmin().from("x_conexion").select("usuario, access_token, refresh_token, vence, conectada").eq("id", 1).maybeSingle();
  if (error) throw error;
  return (data as Fila | null) ?? null;
}

async function guardarTokens(t: Tokens, extra: Record<string, unknown> = {}): Promise<void> {
  const ahora = new Date().toISOString();
  const { error } = await supabaseAdmin()
    .from("x_conexion")
    .upsert({ id: 1, access_token: t.access, refresh_token: t.refresh, vence: t.vence.toISOString(), actualizada: ahora, ...extra }, { onConflict: "id" });
  if (error) throw error;
}

export async function guardarConexion(t: Tokens, usuario: string | null): Promise<void> {
  await guardarTokens(t, { usuario, conectada: new Date().toISOString() });
}

export type EstadoConexion = { usuario: string | null; conectada: string } | null;

export async function estadoConexion(): Promise<EstadoConexion> {
  const f = await leerFila();
  return f ? { usuario: f.usuario, conectada: f.conectada } : null;
}

export async function desconectar(): Promise<void> {
  const f = await leerFila();
  if (f) await revocar(f.refresh_token);
  const { error } = await supabaseAdmin().from("x_conexion").delete().eq("id", 1);
  if (error) throw error;
}

/**
 * Un access token que sirva ahora: el guardado o, si está por vencer, uno nuevo con el refresh token (X cambia el
 * refresh token en cada uso, así que se guarda el nuevo). Si dos pedidos renovaran a la vez, uno fallaría: con
 * publicaciones a mano o programadas, no pasa.
 */
async function tokenVigente(): Promise<string> {
  const f = await leerFila();
  if (!f) throw new ErrorX("La cuenta de X no está conectada.", 409);
  if (Date.parse(f.vence) > Date.now()) return f.access_token;
  const r = await pedirToken({ grant_type: "refresh_token", refresh_token: f.refresh_token });
  const tokens = r.status === 200 ? tokensDe(r.json, new Date(), f.refresh_token) : null;
  if (!tokens) throw new ErrorX(r.status === 400 || r.status === 401 ? "La conexión con X venció. Volvé a conectar la cuenta." : mensajeDeX(r.status, r.json), 409);
  await guardarTokens(tokens);
  return tokens.access;
}

/** Publica un post en la cuenta de Rinde. `clave` evita publicarlo dos veces si el pedido se repite. */
export async function publicar(texto: string, clave?: string): Promise<{ id: string; url: string }> {
  const access = await tokenVigente();
  const res = await fetch(`${API}/tweets`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json", ...(clave ? { "Idempotency-Key": clave } : {}) },
    body: JSON.stringify({ text: texto }),
    signal: AbortSignal.timeout(TIEMPO),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => null)) as { data?: { id?: unknown } } | null;
  const id = typeof j?.data?.id === "string" ? j.data.id : null;
  if (!res.ok || !id) throw new ErrorX(mensajeDeX(res.status, j));
  return { id, url: `https://x.com/${CUENTA}/status/${id}` };
}
