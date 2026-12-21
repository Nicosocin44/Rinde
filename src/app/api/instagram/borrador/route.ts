import { fallo, json, soloEquipo } from "@/lib/admin/servidor";
import { esPlantilla, PLANTILLAS } from "@/lib/instagram/plantillas";

/** El borrador de una pieza (`?plantilla=dolar`): el texto sugerido y dónde ver la imagen. Solo para el equipo. */
export async function GET(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  const plantilla = new URL(req.url).searchParams.get("plantilla") ?? "dolar";
  if (!esPlantilla(plantilla)) return json({ error: "No existe esa pieza." }, 404);
  try {
    const pieza = await PLANTILLAS[plantilla]();
    if (!pieza) return json({ error: "Faltan los datos para armar la pieza. Probá de nuevo en un rato." }, 503);
    return json({ caption: pieza.caption, alt: pieza.alt, imagen: `/api/instagram/imagen/${plantilla}?v=${Date.now()}` });
  } catch (e) {
    return fallo(e, "Instagram", "borrador");
  }
}
