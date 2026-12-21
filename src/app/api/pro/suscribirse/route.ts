import { z } from "zod";
import { esPro } from "@/lib/pro/estado";
import { crearSuscripcion, mercadoPagoDisponible } from "@/lib/pro/mercadopago";
import { guardarDesdeMercadoPago, leerSuscripcion, usuarioDelPedido } from "@/lib/pro/servidor";
import { fallo, json } from "../respuestas";

const cuerpo = z.object({ email: z.email().max(200) });

/** Crea la suscripción mensual en Mercado Pago y devuelve el link de pago. Hace falta una sesión. */
export async function POST(req: Request) {
  if (!mercadoPagoDisponible()) return json({ error: "Los pagos todavía no están habilitados." }, 503);
  const usuario = await usuarioDelPedido(req);
  if (!usuario) return json({ error: "Ingresá con tu mail para pasarte a Pro." }, 401);
  const datos = cuerpo.safeParse(await req.json().catch(() => null));
  if (!datos.success) return json({ error: "Revisá el mail: parece que tiene un error." }, 400);

  try {
    if (esPro(await leerSuscripcion(usuario.id))) return json({ error: "Ya tenés Pro." }, 409);
    const { id, linkDePago } = await crearSuscripcion({ userId: usuario.id, email: datos.data.email.trim(), volverA: urlDeVuelta(req) });
    // Se anota ya, pendiente: al volver se consulta directo por su número (el buscador de Mercado Pago tarda en
    // mostrar las suscripciones nuevas) y, si la persona se arrepiente, se puede cancelar.
    await guardarDesdeMercadoPago({ id, status: "pending", external_reference: usuario.id, next_payment_date: null }).catch((e) =>
      console.error("[pro] anotar pendiente:", e instanceof Error ? e.message : e),
    );
    return json({ linkDePago });
  } catch (e) {
    return fallo(e, "suscribirse");
  }
}

/** Adonde vuelve la persona después de pagar. Mercado Pago pide https: en la compu se vuelve al sitio publicado. */
function urlDeVuelta(req: Request): string {
  const origen = new URL(req.url).origin;
  const base = origen.startsWith("https://") ? origen : "https://www.donderinde.com.ar";
  return `${base}/?pro=listo`;
}
