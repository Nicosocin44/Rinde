import { cancelarTodo, usuarioDelPedido } from "@/lib/pro/servidor";
import { fallo, json } from "../respuestas";

/** Botón de baja (y paso previo a borrar la cuenta): cancela en Mercado Pago. Los días ya pagados siguen con Pro. */
export async function POST(req: Request) {
  const usuario = await usuarioDelPedido(req);
  if (!usuario) return json({ error: "Ingresá a tu cuenta." }, 401);
  try {
    return json({ suscripcion: await cancelarTodo(usuario.id) });
  } catch (e) {
    return fallo(e, "cancelar");
  }
}
