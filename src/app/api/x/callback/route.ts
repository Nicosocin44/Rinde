import { NextResponse, type NextRequest } from "next/server";
import { mismoState } from "@/lib/admin/comun";
import { desempaquetarCookie } from "@/lib/x/oauth";
import { canjearCodigo, COOKIE, cuentaDelToken, CUENTA, guardarConexion, revocar, RUTA_COOKIE } from "@/lib/x/servidor";

type Resultado = "conectada" | "sin-confirmar" | "otra-cuenta" | "cancelada" | "vencida" | "error";

/**
 * Adonde vuelve X después de que la cuenta autoriza a Rinde (o no). Revisa que el `state` sea el de la cookie, cambia
 * el código por los tokens y los guarda si la cuenta es la de Rinde. Siempre termina en /admin/x con el resultado.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const guardado = desempaquetarCookie(req.cookies.get(COOKIE)?.value);
  const resultado = await procesar(params, guardado);
  const res = NextResponse.redirect(new URL(`/admin/x?x=${resultado}`, req.url), 303);
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(COOKIE, "", { path: RUTA_COOKIE, maxAge: 0 });
  return res;
}

async function procesar(params: URLSearchParams, guardado: { state: string; verifier: string } | null): Promise<Resultado> {
  if (params.get("error")) return "cancelada";
  const code = params.get("code");
  const state = params.get("state");
  if (!guardado || !code || !state || !mismoState(state, guardado.state)) return "vencida";
  try {
    const tokens = await canjearCodigo(code, guardado.verifier);
    const usuario = await cuentaDelToken(tokens.access);
    if (usuario && usuario.toLowerCase() !== CUENTA.toLowerCase()) {
      await revocar(tokens.refresh);
      return "otra-cuenta";
    }
    await guardarConexion(tokens, usuario);
    return usuario ? "conectada" : "sin-confirmar";
  } catch (e) {
    console.error("[x] callback:", e instanceof Error ? e.message : e);
    return "error";
  }
}
