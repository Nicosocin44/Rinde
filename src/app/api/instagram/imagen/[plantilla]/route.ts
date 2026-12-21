import { esPlantilla, jpegDe, PLANTILLAS } from "@/lib/instagram/plantillas";

/**
 * La imagen de una pieza para Instagram, en JPEG y con los datos del momento. Es pública porque Instagram la baja de
 * acá al publicar; solo muestra datos que ya están en el sitio, y nadie puede cambiar lo que dice.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ plantilla: string }> }) {
  const { plantilla } = await params;
  if (!esPlantilla(plantilla)) return new Response("No existe esa imagen.", { status: 404 });
  const pieza = await PLANTILLAS[plantilla]();
  if (!pieza) return new Response("Faltan los datos para armar la imagen.", { status: 503, headers: { "Cache-Control": "no-store" } });
  const jpeg = await jpegDe(pieza);
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=0, s-maxage=60" } });
}
