import { fallo, json, soloEquipo } from "@/lib/admin/servidor";
import { CUENTA, desconectar, estadoConexion, instagramConfigurado } from "@/lib/instagram/servidor";

/** Cómo está la conexión con Instagram (GET) y desconectarla (DELETE). Solo para el equipo. */
export async function GET(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  try {
    return json({ cuenta: CUENTA, configurada: instagramConfigurado(), conexion: await estadoConexion() });
  } catch (e) {
    return fallo(e, "Instagram", "estado");
  }
}

export async function DELETE(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  try {
    await desconectar();
    return json({ conexion: null });
  } catch (e) {
    return fallo(e, "Instagram", "desconectar");
  }
}
