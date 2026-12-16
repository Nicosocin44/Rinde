import { hoyAR } from "@/lib/calculos";
import { enviarInformes } from "@/lib/informe/proceso";
import { autorizado, corrida, diaDe, respuesta } from "@/lib/programado";

/**
 * Domingos 10:00, hora argentina (vercel.json): manda el informe a cada usuario Pro, con su PDF. A las 10:30 corre de
 * nuevo y solo manda lo que haya fallado. A mano, `?prueba=mail@ejemplo.com` lo manda solo a ese mail, sin anotar nada.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 800;

export async function POST(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado" }, 401);
  const c = corrida(req);
  // Si Vercel entrega tarde una corrida (después de una caída), el informe del domingo no sale el lunes.
  if (c && hoyAR(c.programada) !== hoyAR()) return respuesta({ salteado: "La corrida era de otro día." });
  const prueba = new URL(req.url).searchParams.get("prueba")?.trim() || undefined;
  if (prueba && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(prueba)) return respuesta({ error: "Mail de prueba inválido" }, 400);
  try {
    return respuesta(await enviarInformes(diaDe(req), { prueba }));
  } catch (e) {
    console.error("[informe] enviar:", e instanceof Error ? e.message : e);
    return respuesta({ error: "No se pudo mandar el informe" }, 500);
  }
}
