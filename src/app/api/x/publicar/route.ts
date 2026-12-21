import { revisarTexto } from "@/lib/x/texto";
import { publicar } from "@/lib/x/servidor";
import { fallo, json, soloEquipo } from "@/lib/admin/servidor";

/** Publica un post en la cuenta de Rinde en X. Solo para el equipo, y solo cuando alguien aprieta "Publicar". */
export async function POST(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  const cuerpo = (await req.json().catch(() => null)) as { texto?: unknown; clave?: unknown } | null;
  const revisado = revisarTexto(cuerpo?.texto);
  if (!revisado.ok) return json({ error: revisado.error }, 400);
  const clave = typeof cuerpo?.clave === "string" && /^[\w-]{8,64}$/.test(cuerpo.clave) ? cuerpo.clave : undefined;
  try {
    return json(await publicar(revisado.texto, clave), 201);
  } catch (e) {
    return fallo(e, "X", "publicar");
  }
}
