import { revisarAlertas } from "@/lib/alertas/revision";
import { autorizado, corrida, respuesta } from "@/lib/programado";

/**
 * Cada 10 minutos (vercel.json): revisa las alertas de los usuarios Pro y manda un mail con las que empezaron a
 * cumplirse. Solo la llama Vercel (CRON_SECRET).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Una corrida que Vercel entrega tarde (después de una caída) no sirve: la siguiente ya está por llegar. */
const VIEJA_MS = 9 * 60 * 1000;

export async function POST(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado" }, 401);
  const c = corrida(req);
  if (c && Date.now() - c.programada.getTime() > VIEJA_MS) return respuesta({ salteado: "Corrida atrasada." });
  try {
    const r = await revisarAlertas();
    if (r.avisadas || r.fallidos) console.info("[alertas] revisión:", JSON.stringify(r));
    return respuesta(r);
  } catch (e) {
    console.error("[alertas] revisar:", e instanceof Error ? e.message : e);
    return respuesta({ error: "No se pudieron revisar las alertas" }, 500);
  }
}
