import { tipoDeMail } from "@/lib/informe/baja";
import { supabaseAdmin } from "@/lib/pro/servidor";

/**
 * Baja (o alta) de los mails de Rinde con el token del link del mail: `?t=<token>&que=informe|alertas|cartera[&activar=1]`.
 * También atiende la baja de un clic de Gmail y Apple Mail (cabecera List-Unsubscribe-Post).
 */
export const dynamic = "force-dynamic";

const json = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ error: "Link inválido" }, 400);
  const que = tipoDeMail(url.searchParams.get("que"));
  const activar = url.searchParams.get("activar") === "1";
  const { data, error } = await supabaseAdmin()
    .from("avisos_mail")
    .update({ [que]: activar, actualizado: new Date().toISOString() })
    .eq("token", token)
    .select(que);
  if (error) {
    console.error("[mail] baja:", error.message);
    return json({ error: "No pudimos guardar el cambio. Probá de nuevo en un rato." }, 500);
  }
  if (!data?.length) return json({ error: "Link inválido" }, 404);
  return json(data[0]);
}
