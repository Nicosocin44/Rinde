import type { Tramite } from "./tramites";

/**
 * Abrir desde cualquier lugar (el pie, Legal) el formulario de contacto o el de arrepentimiento y baja. El panel se
 * descarga recién cuando alguien lo pide: si se toca antes de que esté listo, el pedido queda anotado acá y se abre
 * apenas se monta.
 */
export const EVENTO_ABRIR_CONTACTO = "rinde:abrir-contacto";

export type Formulario = "consulta" | Tramite;

let pedidoPendiente: Formulario | null = null;

export function abrirContacto(formulario: Formulario = "consulta") {
  pedidoPendiente = formulario;
  window.dispatchEvent(new Event(EVENTO_ABRIR_CONTACTO));
}

/** Para el anfitrión: qué se pidió abrir, si se pidió algo (y lo da por atendido). */
export function tomarPedidoContacto(): Formulario | null {
  const habia = pedidoPendiente;
  pedidoPendiente = null;
  return habia;
}
