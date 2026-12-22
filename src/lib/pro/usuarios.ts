import { esPro, type Suscripcion } from "./estado";
import { supabaseAdmin } from "./servidor";

/** Lecturas del servidor que comparten los mails de Rinde Pro (alertas y avisos de la cartera). */

const LOTE = 1000;

/** Todas las filas de una consulta (la API devuelve hasta 1000 por pedido, aunque se le pida más). */
export async function todas<T>(pedir: (desde: number, hasta: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<T[]> {
  const salida: T[] = [];
  for (let desde = 0; ; desde += LOTE) {
    const { data, error } = await pedir(desde, desde + LOTE - 1);
    if (error) throw new Error(error.message);
    salida.push(...((data ?? []) as T[]));
    if (!data || data.length < LOTE) return salida;
  }
}

/** Los usuarios con Pro vigente que no apagaron ese tipo de mail (tabla `avisos_mail`). */
export async function usuariosConMail(que: "alertas" | "cartera", ahora: Date): Promise<Set<string>> {
  const sb = supabaseAdmin();
  const [subs, bajas] = await Promise.all([
    todas<Suscripcion & { user_id: string }>((d, h) => sb.from("suscripciones").select("user_id, origen, estado, vence, mp_preapproval_id, codigo").order("user_id").range(d, h)),
    todas<{ user_id: string }>((d, h) => sb.from("avisos_mail").select("user_id").eq(que, false).order("user_id").range(d, h)),
  ]);
  const noQuieren = new Set(bajas.map((b) => b.user_id));
  return new Set(subs.filter((s) => esPro(s, ahora) && !noQuieren.has(s.user_id)).map((s) => s.user_id));
}
