"use client";

import { supabase } from "@/lib/cuenta/cliente";
import { esPro, type Suscripcion } from "./estado";

/** Pedidos del navegador a la base y a las rutas /api/pro, con la sesión de Supabase. Carga el SDK: solo se usa al abrir el cartel. */

const DIA = 86_400_000;

async function token(): Promise<string | null> {
  const { data } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
  return data.session?.access_token ?? null;
}

export async function llamarPro<T>(ruta: string, cuerpo?: unknown): Promise<{ ok: true; datos: T } | { ok: false; error: string }> {
  try {
    const t = await token();
    const res = await fetch(ruta, { method: "POST", headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify(cuerpo ?? {}) });
    const j = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) return { ok: false, error: j.error ?? "No pudimos conectarnos. Probá de nuevo en un rato." };
    return { ok: true, datos: j };
  } catch {
    return { ok: false, error: "No pudimos conectarnos. Revisá tu conexión y probá de nuevo." };
  }
}

/** Le pregunta a Mercado Pago por las suscripciones del usuario y devuelve cómo quedó. */
export async function confirmarConMercadoPago(preapprovalId?: string | null): Promise<Suscripcion | null | undefined> {
  const r = await llamarPro<{ suscripcion: Suscripcion | null }>("/api/pro/confirmar", preapprovalId ? { preapproval_id: preapprovalId } : {});
  return r.ok ? r.datos.suscripcion : undefined;
}

/**
 * La suscripción del usuario de la sesión. Lee la base y, si es de Mercado Pago y venció, está por vencer o quedó
 * pendiente, le pregunta a Mercado Pago (así un cobro nuevo o una baja se ven aunque el webhook no haya llegado).
 * `undefined`: no se pudo consultar.
 */
export async function suscripcionActual(ahora = Date.now()): Promise<Suscripcion | null | undefined> {
  const sb = supabase();
  if (!sb) return undefined;
  const { data, error } = await sb.from("suscripciones").select("origen, estado, vence, mp_preapproval_id, codigo").maybeSingle();
  if (error) return undefined;
  const s = (data as Suscripcion | null) ?? null;
  const porVencer = !!s?.vence && Date.parse(s.vence) - ahora < 2 * DIA;
  if (s?.origen === "mercadopago" && s.estado !== "cancelada" && (!esPro(s) || porVencer)) return (await confirmarConMercadoPago()) ?? s;
  return s;
}
