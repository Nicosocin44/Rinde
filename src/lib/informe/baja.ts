import { supabaseAdmin } from "@/lib/pro/servidor";

/**
 * El token de los links "Dejar de recibir…" de los mails de Rinde (informe semanal y alertas). Crea la fila de
 * preferencias del usuario si no la tenía. Solo servidor.
 */
export async function tokenDeBaja(userId: string): Promise<string> {
  const sb = supabaseAdmin();
  await sb.from("avisos_mail").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  const { data, error } = await sb.from("avisos_mail").select("token").eq("user_id", userId).single();
  if (error || !data) throw new Error(`Sin token de baja: ${error?.message ?? "no hay fila"}`);
  return data.token as string;
}

/** Los links de baja de un tipo de mail: la página (para el link del mail) y la ruta (para la baja de un clic de Gmail). */
export function linksDeBaja(base: string, token: string, que: "informe" | "alertas"): { url: string; post: string } {
  const t = encodeURIComponent(token);
  return { url: `${base}/mail/baja?t=${t}${que === "alertas" ? "&que=alertas" : ""}`, post: `${base}/api/mail/baja?t=${t}&que=${que}` };
}
