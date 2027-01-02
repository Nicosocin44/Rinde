import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { pro } from "@/config/pro";
import { sinMails } from "@/lib/sin-mails";
import type { Preapproval } from "./estado";

/**
 * Suscripciones de Mercado Pago (API de preapproval, "suscripción sin plan asociado"): así cada suscripción lleva
 * el ID del usuario de Rinde en `external_reference` y el webhook sabe de quién es. Solo en el servidor: usa el
 * access token, que nunca llega al navegador.
 */

const API = "https://api.mercadopago.com";

const esquemaPreapproval = z.object({
  id: z.string(),
  status: z.enum(["pending", "authorized", "paused", "cancelled"]),
  external_reference: z.string().nullish(),
  next_payment_date: z.string().nullish(),
  init_point: z.string().nullish(),
});

export class ErrorMercadoPago extends Error {
  constructor(
    public readonly status: number,
    public readonly detalle: string,
  ) {
    super(`Mercado Pago respondió ${status}: ${sinMails(detalle)}`);
    this.name = "ErrorMercadoPago";
  }
}

export function mercadoPagoDisponible(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);
}

/** Esperas antes de cada reintento (ms). */
const ESPERAS = [700, 1600, 3000];

/**
 * Un pedido a la API. Si Mercado Pago responde "demasiados pedidos" (429), espera y reintenta. Ante un error suyo
 * (5xx) reintenta solo lo que se puede repetir sin efectos de más (consultar o cancelar, no crear).
 */
async function pedir(ruta: string, init?: { method?: string; body?: unknown }): Promise<unknown> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new ErrorMercadoPago(503, "Falta MERCADOPAGO_ACCESS_TOKEN");
  const metodo = init?.method ?? "GET";
  for (let intento = 0; ; intento++) {
    const res = await fetch(`${API}${ruta}`, {
      method: metodo,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const texto = await res.text();
    if (res.ok) return texto ? JSON.parse(texto) : null;
    const reintentable = res.status === 429 || (res.status >= 500 && metodo !== "POST");
    if (!reintentable || intento >= ESPERAS.length) throw new ErrorMercadoPago(res.status, texto.slice(0, 300));
    const pide = Number(res.headers.get("retry-after"));
    await new Promise((r) => setTimeout(r, Number.isFinite(pide) && pide > 0 && pide <= 5 ? pide * 1000 : ESPERAS[intento]));
  }
}

function aPreapproval(x: z.infer<typeof esquemaPreapproval>): Preapproval {
  return { id: x.id, status: x.status, external_reference: x.external_reference ?? null, next_payment_date: x.next_payment_date ?? null };
}

/** Crea la suscripción mensual en estado pendiente y devuelve el link de pago de Mercado Pago. */
export async function crearSuscripcion({ userId, email, volverA }: { userId: string; email: string; volverA: string }): Promise<{ id: string; linkDePago: string }> {
  const r = esquemaPreapproval.parse(
    await pedir("/preapproval", {
      method: "POST",
      body: {
        reason: pro.motivo,
        external_reference: userId,
        payer_email: email,
        back_url: volverA,
        status: "pending",
        auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: pro.precioMensual, currency_id: "ARS" },
      },
    }),
  );
  if (!r.init_point) throw new ErrorMercadoPago(502, "La suscripción no trajo link de pago");
  return { id: r.id, linkDePago: r.init_point };
}

export async function obtenerSuscripcion(id: string): Promise<Preapproval> {
  return aPreapproval(esquemaPreapproval.parse(await pedir(`/preapproval/${encodeURIComponent(id)}`)));
}

/** Las suscripciones de un usuario de Rinde, de la más nueva a la más vieja. */
export async function suscripcionesDe(userId: string): Promise<Preapproval[]> {
  const r = z
    .object({ results: z.array(esquemaPreapproval.extend({ date_created: z.string().nullish(), last_modified: z.string().nullish() })) })
    .parse(await pedir(`/preapproval/search?external_reference=${encodeURIComponent(userId)}&limit=20`));
  return r.results
    .filter((x) => x.external_reference === userId)
    .sort((a, b) => (b.last_modified ?? b.date_created ?? "").localeCompare(a.last_modified ?? a.date_created ?? ""))
    .map(aPreapproval);
}

/** Un cobro de una suscripción (topic subscription_authorized_payment): sirve para saber de qué suscripción es. */
export async function suscripcionDelCobro(id: string): Promise<string | null> {
  const r = z.object({ preapproval_id: z.string().nullish() }).parse(await pedir(`/authorized_payments/${encodeURIComponent(id)}`));
  return r.preapproval_id ?? null;
}

/** Cancelar es definitivo en Mercado Pago: deja de cobrar. Los días ya pagados se conservan en Rinde. */
export async function cancelarSuscripcion(id: string): Promise<Preapproval> {
  return aPreapproval(esquemaPreapproval.parse(await pedir(`/preapproval/${encodeURIComponent(id)}`, { method: "PUT", body: { status: "cancelled" } })));
}

/**
 * Firma del webhook (encabezado x-signature: "ts=…,v1=…"). Se firma "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
 * con la clave secreta que da el panel de Mercado Pago (Webhooks → Configurar notificaciones).
 */
export function firmaValida({ firma, requestId, dataId, secreto }: { firma: string | null; requestId: string | null; dataId: string; secreto: string }): boolean {
  if (!firma) return false;
  const partes = Object.fromEntries(firma.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  const ts = partes.ts;
  const v1 = partes.v1;
  if (!ts || !v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifiesto = `id:${id};`;
  if (requestId) manifiesto += `request-id:${requestId};`;
  manifiesto += `ts:${ts};`;
  const esperado = createHmac("sha256", secreto).update(manifiesto).digest("hex");
  const a = Buffer.from(esperado, "hex");
  const b = Buffer.from(v1, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
