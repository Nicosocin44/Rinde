import { desconectar, estadoConexion, xConfigurado, CUENTA } from "@/lib/x/servidor";
import { fallo, json, soloEquipo } from "@/lib/admin/servidor";

/** Cómo está la conexión con X (GET) y desconectarla (DELETE). Solo para el equipo. */
export async function GET(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  try {
    return json({ cuenta: CUENTA, configurada: xConfigurado(), conexion: await estadoConexion() });
  } catch (e) {
    return fallo(e, "X", "estado");
  }
}

export async function DELETE(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  try {
    await desconectar();
    return json({ conexion: null });
  } catch (e) {
    return fallo(e, "X", "desconectar");
  }
}
