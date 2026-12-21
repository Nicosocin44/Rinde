import { NextResponse } from "next/server";
import { nuevoState } from "@/lib/admin/comun";
import { json, soloEquipo } from "@/lib/admin/servidor";
import { urlDeAutorizacion } from "@/lib/instagram/oauth";
import { appId, COOKIE, instagramConfigurado, redirectUri, RUTA_COOKIE } from "@/lib/instagram/servidor";

/**
 * Empieza la conexión: devuelve el link para autorizar a Rinde en Instagram y deja una cookie con el `state`. Solo esa
 * cookie le permite a /api/instagram/callback guardar el permiso, así que nadie de afuera puede conectar otra cuenta.
 */
export async function POST(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  if (!instagramConfigurado()) return json({ error: "Faltan INSTAGRAM_APP_ID e INSTAGRAM_APP_SECRET en el servidor." }, 503);
  const state = nuevoState();
  const res = NextResponse.json({ url: urlDeAutorizacion({ appId: appId(), redirectUri: redirectUri(), state }) }, { headers: { "Cache-Control": "no-store" } });
  // Lax: Instagram vuelve con una navegación GET de otro sitio, y esa sí lleva la cookie.
  res.cookies.set(COOKIE, state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: RUTA_COOKIE, maxAge: 600 });
  return res;
}
