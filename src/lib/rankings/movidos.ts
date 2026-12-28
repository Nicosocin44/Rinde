/** Lo mínimo que hace falta para saber cuánto se movió algo hoy. */
export type Movido = { ticker: string; nombre: string | null; precio: number; variacion: number; volumen: number };

/**
 * Los que más subieron y los que más bajaron hoy, entre los más operados: un papel que casi no se negocia puede marcar
 * +20 % con una sola operación, y eso no cuenta nada del día. Los que quedaron en cero no van en ninguna de las dos listas.
 */
export function masMovidos(lista: (Omit<Movido, "variacion"> & { variacion: number | null })[], { masOperados = 60, cantidad = 4 } = {}): { suben: Movido[]; bajan: Movido[] } {
  const operados = lista
    .filter((x): x is Movido => x.variacion !== null && Number.isFinite(x.variacion) && x.volumen > 0)
    .sort((a, b) => b.volumen - a.volumen)
    .slice(0, masOperados);
  const porVariacion = [...operados].sort((a, b) => b.variacion - a.variacion || a.ticker.localeCompare(b.ticker));
  return {
    suben: porVariacion.filter((x) => x.variacion > 0).slice(0, cantidad),
    bajan: porVariacion.filter((x) => x.variacion < 0).reverse().slice(0, cantidad),
  };
}
