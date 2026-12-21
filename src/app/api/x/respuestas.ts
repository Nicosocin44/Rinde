import { delEquipo, ErrorX } from "@/lib/x/servidor";

/** Respuestas comunes de las rutas de X: JSON, sin caché, y solo para el equipo. */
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

export function fallo(e: unknown, accion: string): Response {
  if (e instanceof ErrorX) return json({ error: e.message }, e.status);
  console.error(`[x] ${accion}:`, e instanceof Error ? e.message : e);
  return json({ error: "No pudimos hablar con X. Probá de nuevo en un rato." }, 502);
}
