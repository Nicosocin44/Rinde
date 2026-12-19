/**
 * Dónde va el nombre de cada punto de un gráfico de dispersión (el ticker de cada bono o letra) sin que se encimen.
 * Puro: prueba arriba, abajo, a la derecha y a la izquierda del punto, en ese orden, y se queda con el primer lugar
 * libre (sin tocar otra etiqueta, otro punto ni el borde). Si no hay lugar, ese punto queda sin nombre: se ve al
 * tocarlo. Los puntos van en orden de prioridad (primero los que más importa nombrar).
 */

export type Caja = { x: number; y: number; w: number; h: number };
export type PuntoEtiqueta = { id: string; px: number; py: number; texto: string };
export type Ubicacion = { x: number; y: number; ancla: "start" | "middle" | "end" };

const choca = (a: Caja, b: Caja) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function ubicarEtiquetas(
  puntos: PuntoEtiqueta[],
  { ancho, alto, anchoLetra = 6.4, altoLetra = 11, radio = 5, separacion = 4, ocupadas = [] as Caja[] }: { ancho: number; alto: number; anchoLetra?: number; altoLetra?: number; radio?: number; separacion?: number; ocupadas?: Caja[] },
): Map<string, Ubicacion> {
  const salida = new Map<string, Ubicacion>();
  const tomadas: Caja[] = [...ocupadas];
  const circulos: Caja[] = puntos.map((p) => ({ x: p.px - radio, y: p.py - radio, w: radio * 2, h: radio * 2 }));
  for (const [i, p] of puntos.entries()) {
    const w = p.texto.length * anchoLetra;
    const h = altoLetra;
    const d = radio + separacion;
    // La caja es la del texto; `y` de la ubicación es la línea de base (como la usa <text>).
    const opciones: [Caja, Ubicacion][] = [
      [{ x: p.px - w / 2, y: p.py - d - h, w, h }, { x: p.px, y: p.py - d - 2, ancla: "middle" }],
      [{ x: p.px - w / 2, y: p.py + d, w, h }, { x: p.px, y: p.py + d + h - 2, ancla: "middle" }],
      [{ x: p.px + d, y: p.py - h / 2, w, h }, { x: p.px + d, y: p.py + h / 2 - 2, ancla: "start" }],
      [{ x: p.px - d - w, y: p.py - h / 2, w, h }, { x: p.px - d, y: p.py + h / 2 - 2, ancla: "end" }],
    ];
    const libre = opciones.find(
      ([c]) => c.x >= 0 && c.y >= 0 && c.x + c.w <= ancho && c.y + c.h <= alto && !tomadas.some((t) => choca(c, t)) && !circulos.some((k, j) => j !== i && choca(c, k)),
    );
    if (!libre) continue;
    tomadas.push(libre[0]);
    salida.set(p.id, libre[1]);
  }
  return salida;
}
