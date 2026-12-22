import { supabaseAdmin } from "@/lib/pro/servidor";

export const TIPOS_DE_MAIL = ["informe", "alertas", "cartera"] as const;
/** Cada uno es una columna de `avisos_mail`. */
export type TipoDeMail = (typeof TIPOS_DE_MAIL)[number];

/** El `?que=` de un link de baja. Sin él (o con otra cosa), el informe: así salieron los primeros mails. */
export const tipoDeMail = (que: string | null | undefined): TipoDeMail => TIPOS_DE_MAIL.find((t) => t === que) ?? "informe";

/**
 * El token de los links "Dejar de recibir…" de los mails de Rinde (informe semanal, alertas y avisos de la cartera). Crea la fila de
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
export function linksDeBaja(base: string, token: string, que: TipoDeMail): { url: string; post: string } {
  const t = encodeURIComponent(token);
  return { url: `${base}/mail/baja?t=${t}${que === "informe" ? "" : `&que=${que}`}`, post: `${base}/api/mail/baja?t=${t}&que=${que}` };
}
