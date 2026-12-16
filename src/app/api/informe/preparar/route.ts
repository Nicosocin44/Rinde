import { prepararInforme } from "@/lib/informe/proceso";
import { autorizado, diaDe, respuesta } from "@/lib/programado";

/** Domingos 9:00, hora argentina (vercel.json): arma el informe de la semana (números, noticias y textos) y lo guarda. */
export const dynamic = "force-dynamic";
export const maxDuration = 800;

export async function POST(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado" }, 401);
  try {
    const c = await prepararInforme(diaDe(req));
    return respuesta({ semana: c.semana, cifras: c.cifras.length, noticias: c.redaccion.noticias.length, textos: c.origenTexto, titulo: c.redaccion.titulo });
  } catch (e) {
    console.error("[informe] preparar:", e instanceof Error ? e.message : e);
    return respuesta({ error: "No se pudo armar el informe" }, 500);
  }
}
