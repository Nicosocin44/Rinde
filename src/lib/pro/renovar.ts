"use client";

import { supabase } from "@/lib/cuenta/cliente";
import { haySesionGuardada } from "@/lib/cuenta/config";
import { suscripcionActual } from "./api";
import { guardarPro } from "./cliente";
import { esPro } from "./estado";

/**
 * Vuelve a leer la suscripción y actualiza la copia del navegador y el modo (Pro si lo tiene, Simple si no). Si es de
 * Mercado Pago y está por vencer, de paso le pregunta a Mercado Pago si ya cobró el mes nuevo.
 * Devuelve si tiene Pro, o `undefined` si no se pudo saber: ahí la copia queda como estaba.
 */
export async function renovarCopiaPro(): Promise<boolean | undefined> {
  const sb = supabase();
  if (!sb) return undefined;
  const { data: sesion, error } = await sb.auth.getSession();
  // Un error al leer la sesión (sin conexión, por ejemplo) no es salir de la cuenta: no se borra nada.
  if (error) return undefined;
  if (!sesion.session) {
    guardarPro(null);
    return false;
  }
  const s = await suscripcionActual();
  // Si salió de la cuenta mientras contestaba la base, la respuesta ya no vale.
  if (s === undefined || !haySesionGuardada()) return undefined;
  guardarPro(s);
  return esPro(s);
}
