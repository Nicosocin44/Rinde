import { renovarSiHaceFalta } from "@/lib/instagram/servidor";
import { autorizado, respuesta } from "@/lib/programado";

/**
 * Renueva el permiso de Instagram antes de que venza a los 60 días. La llama Vercel los lunes a las 9
 * (vercel.json → instagram-renovar) con CRON_SECRET.
 */
export async function POST(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado." }, 401);
  try {
    return respuesta({ resultado: await renovarSiHaceFalta() });
  } catch (e) {
    console.error("[instagram] renovar:", e instanceof Error ? e.message : e);
    return respuesta({ error: e instanceof Error ? e.message : "No se pudo renovar." }, 502);
  }
}
