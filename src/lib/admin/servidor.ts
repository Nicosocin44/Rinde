import { usuarioDelPedido } from "@/lib/pro/servidor";
import { listaDeEmails } from "./comun";

/**
 * Lo común de las páginas internas del equipo (/admin/x, /admin/instagram) del lado servidor: quién puede usarlas y
 * las respuestas de sus rutas. Nunca se importa desde el navegador.
 */

/** Un error de un servicio externo, con el mensaje que ve el equipo y el código HTTP de la respuesta. */
export class ErrorServicio extends Error {
  constructor(
    mensaje: string,
    readonly status = 502,
  ) {
    super(mensaje);
  }
}

/** Si quien pide es del equipo: su sesión de Rinde tiene un mail de ADMIN_EMAILS. */
export async function delEquipo(req: Request): Promise<"si" | "no" | "sin-sesion"> {
  const usuario = await usuarioDelPedido(req).catch(() => null);
  if (!usuario) return "sin-sesion";
  return listaDeEmails(process.env.ADMIN_EMAILS).includes(usuario.email.toLowerCase()) ? "si" : "no";
}

export function json(cuerpo: unknown, status = 200): Response {
  return Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });
}

/** Null si quien pide es del equipo; si no, la respuesta de rechazo. */
export async function soloEquipo(req: Request): Promise<Response | null> {
  const quien = await delEquipo(req);
  if (quien === "sin-sesion") return json({ error: "Entrá con tu cuenta de Rinde." }, 401);
  if (quien === "no") return json({ error: "Esta página es solo para el equipo de Rinde." }, 403);
  return null;
}

/** La respuesta de una ruta que falló: el mensaje del servicio si lo hay; si no, uno genérico (y el detalle al log). */
export function fallo(e: unknown, servicio: string, accion: string): Response {
  if (e instanceof ErrorServicio) return json({ error: e.message }, e.status);
  console.error(`[${servicio.toLowerCase()}] ${accion}:`, e instanceof Error ? e.message : e);
  return json({ error: `No pudimos hablar con ${servicio}. Probá de nuevo en un rato.` }, 502);
}
