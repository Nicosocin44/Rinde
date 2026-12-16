"use client";

import { supabase } from "@/lib/cuenta/cliente";
import { guardarPro } from "./cliente";
import type { Suscripcion } from "./estado";

/** Vuelve a leer la suscripción de la base y actualiza la copia del navegador (si dejó de tener Pro, vuelve a Simple). */
export async function renovarCopiaPro(): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { data: sesion } = await sb.auth.getSession();
  if (!sesion.session) return guardarPro(null);
  const { data, error } = await sb.from("suscripciones").select("origen, estado, vence, mp_preapproval_id, codigo").maybeSingle();
  if (!error) guardarPro((data as Suscripcion | null) ?? null);
}
