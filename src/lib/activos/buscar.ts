/** Sin acentos ni mayúsculas, para buscar. */
export const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * Busca por ticker o por nombre, sin acentos ni mayúsculas. Primero el ticker exacto, después los que empiezan así, los
 * que tienen una palabra que empieza así y, al final, el resto. A igual coincidencia queda el orden de la lista.
 */
export function buscarActivos<T extends { ticker: string; nombre: string }>(lista: T[], consulta: string, maximo = 40): T[] {
  const q = normalizar(consulta.trim());
  if (!q) return [];
  const palabras = q.split(/\s+/);
  return lista
    .flatMap((a) => {
      const ticker = normalizar(a.ticker);
      const nombre = normalizar(a.nombre);
      if (!palabras.every((p) => ticker.includes(p) || nombre.includes(p))) return [];
      const puntaje = ticker === q ? 4 : ticker.startsWith(q) || nombre.startsWith(q) ? 3 : nombre.split(/[\s.&-]+/).some((p) => p.startsWith(palabras[0]!)) ? 2 : 1;
      return [{ a, puntaje }];
    })
    .sort((x, y) => y.puntaje - x.puntaje)
    .slice(0, maximo)
    .map((x) => x.a);
}
