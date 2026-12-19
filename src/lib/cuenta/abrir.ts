/**
 * Abrir el panel de la cuenta desde el menú ("Ingresar" o "Tu cuenta"). El panel, y con él Supabase, se descarga recién
 * cuando alguien lo pide: si se toca antes de que esté listo, el pedido queda anotado acá y se abre apenas se monta.
 */
export const EVENTO_ABRIR_CUENTA = "rinde:abrir-cuenta";

let pedidoPendiente = false;

export function abrirCuenta() {
  pedidoPendiente = true;
  window.dispatchEvent(new Event(EVENTO_ABRIR_CUENTA));
}

/** Para el anfitrión: si hubo un pedido de abrirlo (y lo da por atendido). */
export function tomarPedidoCuenta(): boolean {
  const habia = pedidoPendiente;
  pedidoPendiente = false;
  return habia;
}
