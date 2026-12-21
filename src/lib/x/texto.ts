/** El texto de un post para X: cómo lo cuenta X y si lleva link (cuesta más). Sin dependencias: lo usan el navegador y el servidor. */

export const LARGO_MAXIMO = 280;
/** X cuenta cada link como 23 caracteres, sea cual sea su largo. */
const LARGO_LINK = 23;
const LINK = /https?:\/\/\S+/gi;

/** Largo del texto como lo cuenta X para el tope de 280. Los emojis pueden contar doble: eso lo avisa X al publicar. */
export function largoParaX(texto: string): number {
  return [...texto.replace(LINK, "x".repeat(LARGO_LINK))].length;
}

/** Si el post lleva un link (con http, www o un dominio suelto que X convierte en link): X lo cobra US$ 0,20 en vez de 0,015. */
export function tieneLink(texto: string): boolean {
  return /https?:\/\/|\bwww\.|\b[\w-]+\.(com|net|org|ar|io|app|dev)\b/i.test(texto);
}

export function revisarTexto(texto: unknown): { ok: true; texto: string } | { ok: false; error: string } {
  const t = typeof texto === "string" ? texto.trim() : "";
  if (!t) return { ok: false, error: "Escribí el texto del post." };
  const largo = largoParaX(t);
  if (largo > LARGO_MAXIMO) return { ok: false, error: `Tiene ${largo} caracteres: X acepta hasta ${LARGO_MAXIMO}.` };
  return { ok: true, texto: t };
}
