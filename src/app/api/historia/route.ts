import { cargarHistoriaAnterior, SERIES_HISTORIA, type SerieHistoria } from "@/lib/data/servicios/historia";

/**
 * Los años anteriores del gráfico de una ficha (al elegir 5A o Máx): /api/historia?ticker=CEPU&serie=ars&antes=2025-11-10.
 * Se guarda una hora: cambia una vez por día, cuando la fuente suma la rueda.
 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const ticker = (p.get("ticker") ?? "").trim().toUpperCase();
  const serie = p.get("serie") as SerieHistoria;
  const antesDe = p.get("antes") ?? "";
  if (!/^[A-Z0-9.]{1,10}$/.test(ticker) || !SERIES_HISTORIA.includes(serie) || !/^\d{4}-\d{2}-\d{2}$/.test(antesDe)) {
    return Response.json({ error: "Falta el ticker, la serie o la fecha." }, { status: 400 });
  }
  try {
    const historia = await cargarHistoriaAnterior(ticker, serie, antesDe);
    if (!historia) return Response.json({ error: "No hay precios anteriores." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    return Response.json(historia, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=3600" } });
  } catch {
    return Response.json({ error: "La fuente no respondió." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
