import { guardarNoticias } from "@/lib/informe/noticias";
import { autorizado, respuesta } from "@/lib/programado";

/** Cada dos horas (vercel.json): guarda las noticias de los medios para el informe del domingo. */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado" }, 401);
  try {
    return respuesta(await guardarNoticias());
  } catch (e) {
    console.error("[informe] noticias:", e instanceof Error ? e.message : e);
    return respuesta({ error: "No se pudieron guardar las noticias" }, 500);
  }
}
