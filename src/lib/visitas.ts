import type { BeforeSendEvent } from "@vercel/analytics";

/**
 * Qué se manda a Vercel Web Analytics de cada visita: solo la página (sin lo que va después de "?" o "#") y nada de
 * las páginas internas (/sistema). Según Vercel, no usa cookies y anota cada visita sin atarla a una persona ni a su IP
 * (https://vercel.com/docs/analytics/privacy-policy); con esto, tampoco le llega nada que se haya puesto en la dirección.
 */
export function limpiarVisita<E extends BeforeSendEvent>(evento: E): E | null {
  const url = new URL(evento.url);
  if (url.pathname === "/sistema" || url.pathname.startsWith("/sistema/")) return null;
  return { ...evento, url: url.origin + url.pathname };
}
