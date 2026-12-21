import { esPro } from "@/lib/pro/estado";
import { ErrorMercadoPago, mercadoPagoDisponible, obtenerSuscripcion, suscripcionesDe } from "@/lib/pro/mercadopago";
import { guardarDesdeMercadoPago, leerSuscripcion, usuarioDelPedido } from "@/lib/pro/servidor";
import { fallo, json } from "../respuestas";

/**
 * Al volver de Mercado Pago (o si el webhook todavía no llegó): trae las suscripciones del usuario, las pasa a nuestra
 * tabla y devuelve cómo quedó. Primero las del buscador, de la más vieja a la más nueva; después, consultadas
 * directo por su número, la que tenemos anotada y la que vino en la vuelta de Mercado Pago (`preapproval_id`): el
 * buscador tarda en mostrar las suscripciones recién creadas.
 */
export async function POST(req: Request) {
  const usuario = await usuarioDelPedido(req);
  if (!usuario) return json({ error: "Ingresá con tu mail." }, 401);
  const cuerpo = (await req.json().catch(() => null)) as { preapproval_id?: unknown } | null;
  const delRetorno = typeof cuerpo?.preapproval_id === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(cuerpo.preapproval_id) ? cuerpo.preapproval_id : null;
  try {
    if (mercadoPagoDisponible()) {
      const anotada = (await leerSuscripcion(usuario.id))?.mp_preapproval_id ?? null;
      const encontradas = await suscripcionesDe(usuario.id);
      for (const mp of [...encontradas].reverse()) await guardarDesdeMercadoPago(mp);
      const vistas = new Set(encontradas.map((x) => x.id));
      for (const id of new Set([anotada, delRetorno])) {
        if (!id || vistas.has(id)) continue;
        const mp = await obtenerSuscripcion(id).catch((e) => {
          if (e instanceof ErrorMercadoPago && e.status === 404) return null;
          throw e;
        });
        // Solo si es de este usuario: un número ajeno en la URL no le da Pro a nadie.
        if (mp && mp.external_reference === usuario.id) await guardarDesdeMercadoPago(mp);
      }
    }
    const suscripcion = await leerSuscripcion(usuario.id);
    return json({ suscripcion, pro: esPro(suscripcion) });
  } catch (e) {
    return fallo(e, "confirmar");
  }
}
