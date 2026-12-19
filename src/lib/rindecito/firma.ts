import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Las respuestas de Rindecito vuelven al navegador firmadas. En la pregunta siguiente el navegador manda la charla
 * entera y el servidor solo acepta las respuestas con su firma: así nadie le hace creer al modelo que ya "aceptó"
 * hablar de otra cosa inventando una respuesta suya en el historial.
 */

export function firmar(clave: string, userId: string, texto: string): string {
  return createHmac("sha256", clave).update(`rindecito\n${userId}\n${texto}`).digest("base64url");
}

export function firmaValida(clave: string, userId: string, texto: string, firma: string): boolean {
  const esperada = Buffer.from(firmar(clave, userId, texto));
  const recibida = Buffer.from(firma);
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}

/** La clave de las firmas: sale de la clave secreta de Supabase (que solo está en el servidor), con otro propósito. */
export function claveDeFirma(): string | null {
  const base = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  return base ? createHmac("sha256", base).update("rindecito-firma-v1").digest("base64url") : null;
}
