import { site } from "@/config/site";
import { fallo, json, soloEquipo } from "@/lib/admin/servidor";
import { revisarCaption } from "@/lib/instagram/oauth";
import { esPlantilla, PLANTILLAS } from "@/lib/instagram/plantillas";
import { publicarImagen } from "@/lib/instagram/servidor";

/**
 * Publica una pieza en la cuenta de Rinde en Instagram, con el texto que revisó el equipo. La imagen se arma de nuevo
 * con los datos de este momento. Solo para el equipo, y solo cuando alguien aprieta "Publicar".
 */
export async function POST(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  const cuerpo = (await req.json().catch(() => null)) as { plantilla?: unknown; caption?: unknown } | null;
  if (!esPlantilla(cuerpo?.plantilla)) return json({ error: "No existe esa pieza." }, 404);
  const revisado = revisarCaption(cuerpo.caption);
  if (!revisado.ok) return json({ error: revisado.error }, 400);
  try {
    const pieza = await PLANTILLAS[cuerpo.plantilla]();
    if (!pieza) return json({ error: "Faltan los datos para armar la imagen. Probá de nuevo en un rato." }, 503);
    const imagen = `${site.url}/api/instagram/imagen/${cuerpo.plantilla}?v=${Date.now()}`;
    return json(await publicarImagen({ imagen, caption: revisado.texto, alt: pieza.alt }), 201);
  } catch (e) {
    return fallo(e, "Instagram", "publicar");
  }
}
