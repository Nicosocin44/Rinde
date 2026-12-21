import { randomBytes, timingSafeEqual } from "node:crypto";

/** Lo puro de las páginas internas: la lista de mails del equipo y el `state` de cada autorización en una red social. */

/** La lista de mails del equipo (ADMIN_EMAILS, separados por coma), en minúscula. */
export const listaDeEmails = (texto: string | undefined) =>
  (texto ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/** Un texto al azar para el `state` de una autorización (contra pedidos falsos). 32 caracteres de base64url. */
export const nuevoState = () => randomBytes(24).toString("base64url");

export function mismoState(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
