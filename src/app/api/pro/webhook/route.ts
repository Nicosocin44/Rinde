import { ErrorMercadoPago, firmaValida, obtenerSuscripcion, suscripcionDelCobro } from "@/lib/pro/mercadopago";
import { guardarDesdeMercadoPago } from "@/lib/pro/servidor";

/**
 * Avisos de Mercado Pago (Webhooks). El aviso trae solo el ID: siempre se vuelve a pedir la suscripción a Mercado Pago
 * con nuestro token, así un aviso falso no puede dar Pro (a lo sumo hace que leamos otra vez lo que dice Mercado Pago).
 * Por eso, si la firma no coincide, el aviso se procesa igual y se anota en el registro qué no coincidió: en la
 * primera prueba en producción (16/12/2026), los avisos reales de suscripciones llegaron con una firma que no
 * coincidía, y rechazarlos hacía perder los cobros y las bajas.
 * Hay que responder 200 rápido; si algo falla, se responde 500 y Mercado Pago reintenta.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const cuerpo = (await req.json().catch(() => null)) as { type?: string; data?: { id?: string | number } } | null;
  const tipo = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? cuerpo?.type ?? "";
  const id = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? (cuerpo?.data?.id != null ? String(cuerpo.data.id) : "");
  if (!id) return new Response(null, { status: 200 });

  const secreto = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (secreto) {
    const firma = req.headers.get("x-signature");
    const requestId = req.headers.get("x-request-id");
    if (!firmaValida({ firma, requestId, dataId: id, secreto })) {
      // Qué variante habría coincidido, para encontrar la causa (nunca se anota la clave ni la firma).
      const idDelCuerpo = cuerpo?.data?.id != null ? String(cuerpo.data.id) : null;
      const variantes = {
        idDelCuerpo: !!idDelCuerpo && idDelCuerpo !== id && firmaValida({ firma, requestId, dataId: idDelCuerpo, secreto }),
        sinRequestId: !!requestId && firmaValida({ firma, requestId: null, dataId: id, secreto }),
      };
      console.warn(
        "[pro] webhook: la firma no coincide, se procesa igual.",
        JSON.stringify({ tipo, consulta: [...url.searchParams.keys()], conFirma: !!firma, conTs: /ts=/.test(firma ?? ""), conRequestId: !!requestId, variantes }),
      );
    }
  }

  try {
    if (tipo === "subscription_preapproval" || tipo === "preapproval") {
      await guardarDesdeMercadoPago(await obtenerSuscripcion(id));
    } else if (tipo === "subscription_authorized_payment") {
      const preapproval = await suscripcionDelCobro(id);
      if (preapproval) await guardarDesdeMercadoPago(await obtenerSuscripcion(preapproval));
    }
    return new Response(null, { status: 200 });
  } catch (e) {
    // Un ID que Mercado Pago no conoce (o de otra cuenta): no hay nada que reintentar.
    if (e instanceof ErrorMercadoPago && e.status === 404) return new Response(null, { status: 200 });
    console.error("[pro] webhook:", tipo, e instanceof Error ? e.message : e);
    return new Response(null, { status: 500 });
  }
}
