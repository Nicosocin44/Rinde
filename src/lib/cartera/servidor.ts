import type { Activo, Movimiento } from "@/lib/calculos";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { todas } from "@/lib/pro/usuarios";

/** La cartera que un usuario guardó en su cuenta, entera. Solo lectura y solo servidor (clave secreta). */
export async function leerCartera(userId: string): Promise<{ activos: Activo[]; movimientos: Movimiento[] }> {
  const sb = supabaseAdmin();
  const leer = <T>(tabla: "cartera_activos" | "cartera_movimientos") =>
    todas<{ datos: T }>((d, h) => sb.from(tabla).select("datos").eq("user_id", userId).order("id").range(d, h)).then((filas) => filas.map((f) => f.datos));
  const [activos, movimientos] = await Promise.all([leer<Activo>("cartera_activos"), leer<Movimiento>("cartera_movimientos")]);
  return { activos, movimientos };
}
