/**
 * Abrir el formulario de contacto desde cualquier lugar (el pie, Legal). El panel se descarga recién cuando alguien lo
 * pide: si se toca "Contacto" antes de que esté listo, el pedido queda anotado acá y se abre apenas se monta.
 */
export const EVENTO_ABRIR_CONTACTO = "rinde:abrir-contacto";

let pedidoPendiente = false;

export function abrirContacto() {
  pedidoPendiente = true;
  window.dispatchEvent(new Event(EVENTO_ABRIR_CONTACTO));
}

/** Para el anfitrión: si hubo un pedido de abrirlo (y lo da por atendido). */
export function tomarPedidoContacto(): boolean {
  const habia = pedidoPendiente;
  pedidoPendiente = false;
  return habia;
}
