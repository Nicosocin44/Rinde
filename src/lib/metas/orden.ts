import type { EstadoMeta, Meta } from "@/lib/calculos";

export type OrdenMetas = "fecha" | "avance" | "porMes";
export type MetaEvaluada = { meta: Meta; estado: EstadoMeta };

/**
 * El orden de la lista de metas: la fecha más cercana, la que va más avanzada o la que pide más por mes. Las cumplidas van
 * siempre al final, porque ya no piden nada. "Por mes" compara pesos con pesos: las metas en dólares se pasan al MEP de hoy
 * solo para ordenar (sin MEP, quedan después de las de pesos).
 */
export function ordenarMetas(lista: MetaEvaluada[], orden: OrdenMetas, mep: number | null): MetaEvaluada[] {
  const enPesos = ({ meta, estado }: MetaEvaluada) => (meta.moneda === "ARS" ? estado.aporteNecesario : mep ? estado.aporteNecesario * mep : -1);
  const comparar: Record<OrdenMetas, (a: MetaEvaluada, b: MetaEvaluada) => number> = {
    fecha: (a, b) => a.meta.fechaObjetivo.localeCompare(b.meta.fechaObjetivo),
    avance: (a, b) => b.estado.avance - a.estado.avance,
    porMes: (a, b) => enPesos(b) - enPesos(a),
  };
  return [...lista].sort((a, b) => Number(a.estado.cumplida) - Number(b.estado.cumplida) || comparar[orden](a, b) || a.meta.nombre.localeCompare(b.meta.nombre, "es"));
}
