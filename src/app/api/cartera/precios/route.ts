import { cargarPreciosCartera } from "@/lib/data/servicios/cartera";

/**
 * Precios para valuar la cartera. Recibe solo los ids de los instrumentos (ej. "cedear:AAPL"), y, si compró hace
 * más de dos años, desde qué año (ej. "desde=2022"). Nunca montos: lo que tiene cada persona no sale de su navegador.
 */
export async function GET(req: Request) {
  const pedido = new URL(req.url).searchParams;
  const ids = (pedido.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^(cedear|accion|bono|on|lecap|cripto):[A-Z0-9.]{1,12}$/.test(s));
  const desde = pedido.get("desde") ?? "";
  try {
    const datos = await cargarPreciosCartera(ids, /^20\d\d$/.test(desde) ? Number(desde) : undefined);
    return Response.json(datos, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("[cartera] precios:", e instanceof Error ? e.message : e);
    return Response.json({ error: "No pudimos traer los precios." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
