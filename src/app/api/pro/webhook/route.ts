import { ErrorMercadoPago, firmaValida, obtenerSuscripcion, suscripcionDelCobro } from "@/lib/pro/mercadopago";
import { guardarDesdeMercadoPago } from "@/lib/pro/servidor";

/**
 * Avisos de Mercado Pago (Webhooks). El aviso trae solo el ID: siempre se vuelve a pedir la suscripción a Mercado Pago
 * con nuestro token, así un aviso falso no puede dar Pro. Si está la clave secreta, además se verifica la firma.
 * Hay que responder 200 rápido; si algo falla, se responde 500 y Mercado Pago reintenta.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const cuerpo = (await req.json().catch(() => null)) as { type?: string; data?: { id?: string | number } } | null;
  const tipo = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? cuerpo?.type ?? "";
  const id = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? (cuerpo?.data?.id != null ? String(cuerpo.data.id) : "");
  if (!id) return new Response(null, { status: 200 });

  const secreto = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (secreto && !firmaValida({ firma: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId: id, secreto })) {
    return new Response("Firma inválida", { status: 401 });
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
