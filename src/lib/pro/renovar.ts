"use client";

import { supabase } from "@/lib/cuenta/cliente";
import { suscripcionActual } from "./api";
import { guardarPro } from "./cliente";

/**
 * Vuelve a leer la suscripción y actualiza la copia del navegador (si dejó de tener Pro, vuelve a Simple). Si es de
 * Mercado Pago y está por vencer, de paso le pregunta a Mercado Pago si ya cobró el mes nuevo.
 */
export async function renovarCopiaPro(): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { data: sesion } = await sb.auth.getSession();
  if (!sesion.session) return guardarPro(null);
  const s = await suscripcionActual();
  if (s !== undefined) guardarPro(s);
}
