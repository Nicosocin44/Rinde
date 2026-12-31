import { cargarActivosQH } from "@/lib/data/servicios/activos-qh";

export const dynamic = "force-dynamic";

/** Lo que se puede elegir en "¿Qué hubiera pasado si…?". La pide la calculadora recién al abrir el buscador. */
export async function GET() {
  try {
    return Response.json(await cargarActivosQH(), { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return Response.json({ error: "La fuente no respondió." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
