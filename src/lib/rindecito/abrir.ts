"use client";

/**
 * Abrir Rindecito desde otra parte del sitio con una pregunta ya escrita (por ejemplo, "Contale tu meta" en Metas).
 * El botón de Rindecito escucha el evento, abre el panel y la manda apenas puede.
 */
export const EVENTO_PREGUNTAR = "rinde:preguntar-rindecito";

export type PedidoRindecito = { texto: string; n: number };

export function preguntarARindecito(texto: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENTO_PREGUNTAR, { detail: texto }));
}
