import { site } from "@/config/site";
import { ErrorServicio } from "@/lib/admin/servidor";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { cuentaDe, GRAPH, hayQueRenovar, mensajeDeInstagram, TOKEN, tokenCortoDe, tokenLargoDe, VERSION } from "./oauth";

/**
 * Lado servidor de la conexión con Instagram: las credenciales de la app (Vercel), el token guardado en
 * `instagram_conexion`, su renovación y la publicación. Nunca se importa desde el navegador.
 */

/** La cuenta de Rinde en Instagram. Solo se guarda una conexión de esta cuenta. */
export const CUENTA = site.redes.instagram;
export const COOKIE = "rinde_ig_oauth";
export const RUTA_COOKIE = "/api/instagram";
export const redirectUri = () => `${site.url}/api/instagram/callback`;

const TIEMPO = 15_000;
const API = `${GRAPH}/${VERSION}`;

function credenciales(): { id: string; secreto: string } | null {
  const id = process.env.INSTAGRAM_APP_ID;
  const secreto = process.env.INSTAGRAM_APP_SECRET;
  return id && secreto ? { id, secreto } : null;
}

export const instagramConfigurado = () => credenciales() !== null;
export const appId = () => credenciales()?.id ?? "";

/** Un pedido a Instagram: devuelve el estado y el cuerpo, o un error con el mensaje para el equipo. */
async function llamar(url: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIEMPO), cache: "no-store" });
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ErrorServicio(mensajeDeInstagram(res.status, json));
  return json;
}

const formulario = (datos: Record<string, string>): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams(datos),
});

/** Cambia el código de la vuelta por un token corto (1 hora) y ese, por uno de 60 días. */
export async function canjearCodigo(code: string): Promise<{ access: string; vence: Date }> {
  const c = credenciales();
  if (!c) throw new ErrorServicio("Faltan INSTAGRAM_APP_ID e INSTAGRAM_APP_SECRET en el servidor.", 503);
  const corto = tokenCortoDe(await llamar(TOKEN, formulario({ client_id: c.id, client_secret: c.secreto, grant_type: "authorization_code", redirect_uri: redirectUri(), code })));
  if (!corto) throw new ErrorServicio("Instagram no devolvió el permiso.");
  const q = new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: c.secreto, access_token: corto });
  const largo = tokenLargoDe(await llamar(`${GRAPH}/access_token?${q}`), new Date());
  if (!largo) throw new ErrorServicio("Instagram no devolvió el permiso de 60 días.");
  return largo;
}

/** La cuenta del token: el id de la cuenta profesional y su @. */
export async function cuentaDelToken(access: string): Promise<{ igUserId: string; usuario: string } | null> {
  return cuentaDe(await llamar(`${API}/me?${new URLSearchParams({ fields: "user_id,username", access_token: access })}`));
}

type Fila = { ig_user_id: string; usuario: string; access_token: string; vence: string; conectada: string; actualizada: string };

async function leerFila(): Promise<Fila | null> {
  const { data, error } = await supabaseAdmin().from("instagram_conexion").select("ig_user_id, usuario, access_token, vence, conectada, actualizada").eq("id", 1).maybeSingle();
  if (error) throw error;
  return (data as Fila | null) ?? null;
}

export async function guardarConexion(t: { access: string; vence: Date }, c: { igUserId: string; usuario: string }): Promise<void> {
  const ahora = new Date().toISOString();
  const { error } = await supabaseAdmin()
    .from("instagram_conexion")
    .upsert({ id: 1, ig_user_id: c.igUserId, usuario: c.usuario, access_token: t.access, vence: t.vence.toISOString(), conectada: ahora, actualizada: ahora }, { onConflict: "id" });
  if (error) throw error;
}

export type EstadoConexion = { usuario: string; conectada: string; vence: string } | null;

export async function estadoConexion(): Promise<EstadoConexion> {
  const f = await leerFila();
  return f ? { usuario: f.usuario, conectada: f.conectada, vence: f.vence } : null;
}

/** Borra la conexión. Para sacarle el permiso del todo, se quita la app desde Instagram (Configuración → Apps y sitios web). */
export async function desconectar(): Promise<void> {
  const { error } = await supabaseAdmin().from("instagram_conexion").delete().eq("id", 1);
  if (error) throw error;
}

/** Renueva el token si hace falta (la llama la tarea programada de los lunes). */
export async function renovarSiHaceFalta(ahora = new Date()): Promise<"renovada" | "al-dia" | "sin-conexion"> {
  const f = await leerFila();
  if (!f) return "sin-conexion";
  if (!hayQueRenovar(new Date(f.vence), new Date(f.actualizada), ahora)) return "al-dia";
  const q = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: f.access_token });
  const t = tokenLargoDe(await llamar(`${GRAPH}/refresh_access_token?${q}`), ahora);
  if (!t) throw new ErrorServicio("Instagram no devolvió el permiso renovado.");
  const { error } = await supabaseAdmin()
    .from("instagram_conexion")
    .update({ access_token: t.access, vence: t.vence.toISOString(), actualizada: ahora.toISOString() })
    .eq("id", 1);
  if (error) throw error;
  return "renovada";
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Publica una imagen con su texto: crea el contenedor (Instagram baja la imagen de `imagen`), espera a que esté listo,
 * lo publica y busca el link del post. La imagen tiene que estar en una dirección pública y ser JPEG.
 */
export async function publicarImagen(p: { imagen: string; caption: string; alt: string }): Promise<{ id: string; url: string }> {
  const f = await leerFila();
  if (!f) throw new ErrorServicio("La cuenta de Instagram no está conectada.", 409);
  const token = f.access_token;
  const contenedor = (await llamar(`${API}/${f.ig_user_id}/media`, formulario({ image_url: p.imagen, caption: p.caption, alt_text: p.alt, access_token: token }))) as { id?: unknown };
  if (typeof contenedor?.id !== "string") throw new ErrorServicio("Instagram no armó el post.");
  for (let i = 0; i < 10; i++) {
    const s = (await llamar(`${API}/${contenedor.id}?${new URLSearchParams({ fields: "status_code", access_token: token })}`)) as { status_code?: unknown };
    if (s?.status_code === "FINISHED") break;
    if (s?.status_code === "ERROR" || s?.status_code === "EXPIRED") throw new ErrorServicio("Instagram no pudo procesar la imagen.");
    if (i === 9) throw new ErrorServicio("Instagram todavía está procesando la imagen. Probá de nuevo en un minuto.");
    await esperar(1500);
  }
  const post = (await llamar(`${API}/${f.ig_user_id}/media_publish`, formulario({ creation_id: contenedor.id, access_token: token }))) as { id?: unknown };
  if (typeof post?.id !== "string") throw new ErrorServicio("Instagram no confirmó la publicación. Revisá la cuenta antes de reintentar.");
  const link = (await llamar(`${API}/${post.id}?${new URLSearchParams({ fields: "permalink", access_token: token })}`).catch(() => null)) as { permalink?: unknown } | null;
  return { id: post.id, url: typeof link?.permalink === "string" ? link.permalink : `https://www.instagram.com/${f.usuario}/` };
}
