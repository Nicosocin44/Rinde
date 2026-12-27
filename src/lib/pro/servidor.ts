import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { pro } from "@/config/pro";
import { sincronizar, type Preapproval, type Suscripcion } from "./estado";
import { cancelarSuscripcion, suscripcionesDe } from "./mercadopago";

/**
 * Lado servidor de Pro: quién hace el pedido (por su sesión de Supabase) y la escritura de `suscripciones`, que solo
 * se hace acá, con la clave secreta. Nunca se importa desde el navegador.
 */

let admin: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error("Faltan las variables de Supabase del servidor");
  return (admin ??= createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } }));
}

export type Usuario = { id: string; email: string };

/** El usuario de la sesión que manda el navegador (Authorization: Bearer <token de Supabase>), o null. */
export async function usuarioDelPedido(req: Request): Promise<Usuario | null> {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;
  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

export async function leerSuscripcion(userId: string): Promise<Suscripcion | null> {
  const { data, error } = await supabaseAdmin().from("suscripciones").select("origen, estado, vence, mp_preapproval_id, codigo").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return (data as Suscripcion | null) ?? null;
}

/** Pasa a nuestra tabla lo que dice Mercado Pago de una suscripción. Devuelve cómo quedó el usuario. */
export async function guardarDesdeMercadoPago(mp: Preapproval): Promise<Suscripcion | null> {
  const userId = mp.external_reference;
  if (!userId || !/^[0-9a-f-]{36}$/i.test(userId)) return null;
  const existente = await leerSuscripcion(userId);
  const nueva = sincronizar(existente, mp, pro.diasDeGracia);
  if (!nueva) return existente;
  const { error } = await supabaseAdmin()
    .from("suscripciones")
    .upsert({ user_id: userId, ...nueva, actualizado: new Date().toISOString() }, { onConflict: "user_id" });
  // 23503: el usuario ya borró su cuenta. No hay nada que guardar.
  if (error && error.code !== "23503") throw error;
  return nueva;
}

/**
 * Corta todo lo que Mercado Pago le podría cobrar a un usuario: la suscripción anotada y cualquier otra que tenga viva
 * (por ejemplo, si pagó dos links). Si Mercado Pago no responde y hay un cobro en juego, falla: quien llama no tiene
 * que dar la baja por hecha. Devuelve cómo quedó el usuario.
 */
export async function cancelarTodo(userId: string): Promise<Suscripcion | null> {
  const actual = await leerSuscripcion(userId);
  const anotada = actual?.mp_preapproval_id && actual.estado !== "cancelada" ? actual.mp_preapproval_id : null;
  const suyas = await suscripcionesDe(userId).catch((e: unknown) => {
    if (anotada) throw e;
    return [];
  });
  // El buscador de Mercado Pago tarda en mostrar las nuevas: la anotada va siempre.
  const vivas = new Set(suyas.filter((s) => s.status !== "cancelled").map((s) => s.id));
  if (anotada) vivas.add(anotada);
  let queda = actual;
  for (const id of vivas) queda = await guardarDesdeMercadoPago(await cancelarSuscripcion(id));
  return queda;
}
