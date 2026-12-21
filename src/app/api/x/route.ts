import { desconectar, estadoConexion, xConfigurado, CUENTA } from "@/lib/x/servidor";
import { fallo, json, soloEquipo } from "./respuestas";

/** Cómo está la conexión con X (GET) y desconectarla (DELETE). Solo para el equipo. */
export async function GET(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  try {
    return json({ cuenta: CUENTA, configurada: xConfigurado(), conexion: await estadoConexion() });
  } catch (e) {
    return fallo(e, "estado");
  }
}

export async function DELETE(req: Request) {
  const rechazo = await soloEquipo(req);
  if (rechazo) return rechazo;
  try {
    await desconectar();
    return json({ conexion: null });
  } catch (e) {
    return fallo(e, "desconectar");
  }
}
