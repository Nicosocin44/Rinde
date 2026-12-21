import { cancelarSuscripcion } from "@/lib/pro/mercadopago";
import { guardarDesdeMercadoPago, leerSuscripcion, usuarioDelPedido } from "@/lib/pro/servidor";
import { fallo, json } from "../respuestas";

/** Botón de baja: cancela la suscripción en Mercado Pago. Los días ya pagados siguen con Pro. */
export async function POST(req: Request) {
  const usuario = await usuarioDelPedido(req);
  if (!usuario) return json({ error: "Ingresá con tu mail." }, 401);
  try {
    const actual = await leerSuscripcion(usuario.id);
    if (actual?.origen !== "mercadopago" || !actual.mp_preapproval_id || actual.estado === "cancelada") return json({ suscripcion: actual });
    const mp = await cancelarSuscripcion(actual.mp_preapproval_id);
    return json({ suscripcion: await guardarDesdeMercadoPago(mp) });
  } catch (e) {
    return fallo(e, "cancelar");
  }
}
