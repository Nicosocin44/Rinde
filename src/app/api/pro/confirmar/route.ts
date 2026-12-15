import { esPro } from "@/lib/pro/estado";
import { mercadoPagoDisponible, suscripcionesDe } from "@/lib/pro/mercadopago";
import { guardarDesdeMercadoPago, leerSuscripcion, usuarioDelPedido } from "@/lib/pro/servidor";
import { fallo, json } from "../respuestas";

/**
 * Al volver de Mercado Pago (o si el webhook todavía no llegó): busca las suscripciones del usuario, las pasa a
 * nuestra tabla y devuelve cómo quedó. De la más vieja a la más nueva, así manda el estado más reciente.
 */
export async function POST(req: Request) {
  const usuario = await usuarioDelPedido(req);
  if (!usuario) return json({ error: "Entrá con tu mail." }, 401);
  try {
    if (mercadoPagoDisponible()) {
      const todas = await suscripcionesDe(usuario.id);
      for (const mp of todas.reverse()) await guardarDesdeMercadoPago(mp);
    }
    const suscripcion = await leerSuscripcion(usuario.id);
    return json({ suscripcion, pro: esPro(suscripcion) });
  } catch (e) {
    return fallo(e, "confirmar");
  }
}
