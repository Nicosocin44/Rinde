import { normalizarTicker } from "@/lib/data/servicios/activo";
import { historiaDeActivo } from "@/lib/data/servicios/activos-qh";

/**
 * El precio en pesos de un activo para "¿Qué hubiera pasado si…?": /api/que-hubiera/historia?ticker=KO. Solo de los que
 * conocemos. Se guarda una hora: la historia cambia una vez por día.
 */
export async function GET(req: Request) {
  const ticker = normalizarTicker(new URL(req.url).searchParams.get("ticker") ?? "");
  if (!ticker) return Response.json({ error: "Falta el ticker." }, { status: 400 });
  try {
    const historia = await historiaDeActivo(ticker);
    if (!historia) return Response.json({ error: "No tenemos su historia de precios." }, { status: 404, headers: { "Cache-Control": "public, s-maxage=600" } });
    return Response.json(historia, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=3600" } });
  } catch {
    return Response.json({ error: "La fuente no respondió." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
