import { ErrorMercadoPago } from "@/lib/pro/mercadopago";

/** Respuestas comunes de las rutas de Pro: JSON, sin caché. */
export function json(cuerpo: unknown, status = 200): Response {
  return Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });
}

export function fallo(e: unknown, accion: string): Response {
  console.error(`[pro] ${accion}:`, e instanceof Error ? e.message : e);
  // Al crear la suscripción, un 4xx casi siempre es el mail: tiene que ser el de una cuenta de Mercado Pago de
  // Argentina (y, con las credenciales de prueba, el de un comprador de prueba).
  if (e instanceof ErrorMercadoPago && e.status >= 400 && e.status < 500 && accion === "suscribirse") {
    return json({ error: "Mercado Pago no aceptó ese mail. Usá el mail con el que entrás a tu cuenta de Mercado Pago." }, 400);
  }
  return json({ error: "No pudimos hablar con Mercado Pago. Probá de nuevo en un rato." }, 502);
}
