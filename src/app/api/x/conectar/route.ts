import { NextResponse } from "next/server";
import { crearPkce, empaquetarCookie, urlDeAutorizacion } from "@/lib/x/oauth";
import { clientId, COOKIE, redirectUri, RUTA_COOKIE, xConfigurado } from "@/lib/x/servidor";
import { json, soloEquipo } from "@/lib/admin/servidor";

/**
 * Empieza la conexión: devuelve el link para autorizar a Rinde en X y deja una cookie con el `state` y el verificador
 * PKCE. Solo la cookie le permite a /api/x/callback guardar tokens, así que nadie de afuera puede conectar otra cuenta.
 */
export async function POST(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  if (!xConfigurado()) return json({ error: "Faltan X_CLIENT_ID y X_CLIENT_SECRET en el servidor." }, 503);
  const { state, verifier, challenge } = crearPkce();
  const res = NextResponse.json({ url: urlDeAutorizacion({ clientId: clientId(), redirectUri: redirectUri(), state, challenge }) }, { headers: { "Cache-Control": "no-store" } });
  // Lax: X vuelve con una navegación GET de otro sitio, y esa sí lleva la cookie.
  res.cookies.set(COOKIE, empaquetarCookie(state, verifier), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: RUTA_COOKIE,
    maxAge: 600,
  });
  return res;
}
