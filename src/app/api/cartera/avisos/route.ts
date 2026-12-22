import { avisarCarteras } from "@/lib/avisos/proceso";
import { hoyAR } from "@/lib/calculos";
import { autorizado, corrida, respuesta } from "@/lib/programado";

/**
 * De lunes a viernes a las 10:00, hora argentina (vercel.json): manda a los usuarios Pro los avisos de su cartera. Solo la
 * llama Vercel (CRON_SECRET).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado" }, 401);
  const c = corrida(req);
  // Si Vercel entrega tarde una corrida (después de una caída), la de ayer no sale hoy: ya está la de hoy.
  if (c && hoyAR(c.programada) !== hoyAR()) return respuesta({ salteado: "La corrida era de otro día." });
  try {
    const r = await avisarCarteras();
    console.info("[avisos] cartera:", JSON.stringify(r));
    return respuesta(r);
  } catch (e) {
    console.error("[avisos] cartera:", e instanceof Error ? e.message : e);
    return respuesta({ error: "No se pudieron mandar los avisos" }, 500);
  }
}
