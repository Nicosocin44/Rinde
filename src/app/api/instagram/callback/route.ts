import { NextResponse, type NextRequest } from "next/server";
import { mismoState } from "@/lib/admin/comun";
import { limpiarCodigo, stateDeCookie } from "@/lib/instagram/oauth";
import { canjearCodigo, COOKIE, cuentaDelToken, CUENTA, guardarConexion, RUTA_COOKIE } from "@/lib/instagram/servidor";

type Resultado = "conectada" | "otra-cuenta" | "cancelada" | "vencida" | "error";

/**
 * Adonde vuelve Instagram después de que la cuenta autoriza a Rinde (o no). Revisa que el `state` sea el de la cookie,
 * cambia el código por un permiso de 60 días y lo guarda si la cuenta es la de Rinde. Siempre termina en
 * /admin/instagram con el resultado.
 */
export async function GET(req: NextRequest) {
  const resultado = await procesar(req.nextUrl.searchParams, stateDeCookie(req.cookies.get(COOKIE)?.value));
  const res = NextResponse.redirect(new URL(`/admin/instagram?ig=${resultado}`, req.url), 303);
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(COOKIE, "", { path: RUTA_COOKIE, maxAge: 0 });
  return res;
}

async function procesar(params: URLSearchParams, guardado: string | null): Promise<Resultado> {
  if (params.get("error")) return "cancelada";
  const code = params.get("code");
  const state = params.get("state");
  if (!guardado || !code || !state || !mismoState(state, guardado)) return "vencida";
  try {
    const token = await canjearCodigo(limpiarCodigo(code));
    const cuenta = await cuentaDelToken(token.access);
    if (!cuenta) return "error";
    if (cuenta.usuario.toLowerCase() !== CUENTA.toLowerCase()) return "otra-cuenta";
    await guardarConexion(token, cuenta);
    return "conectada";
  } catch (e) {
    console.error("[instagram] callback:", e instanceof Error ? e.message : e);
    return "error";
  }
}
