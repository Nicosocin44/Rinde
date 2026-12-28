import { caminoMeta, hitosMeta, mesesCalendario, tasaPorPeriodo, type ContextoMeta, type EstadoMeta, type Meta, type PuntoCamino } from "@/lib/calculos";

export type HitoDelPlan = { proporcion: number; listo: boolean; mes: number | null };

export type PlanMeta = {
  /** Lo que la persona dijo que pone por mes o, si no dijo, lo necesario para llegar en fecha. */
  aporte: number;
  /** Meses con decimales hasta la fecha de la meta (del 20/12 al 17/10 son 9,9). */
  hastaFecha: number;
  /** En cuántos meses llega con ese aporte. null = no llega. */
  llega: number | null;
  /** El camino mes a mes que se dibuja. */
  camino: PuntoCamino[];
  /** true si llega tan lejos que no entra en el gráfico: se avisa en el borde. */
  llegaFuera: boolean;
  /** 25, 50, 75 y 100 %, con el mes en que se llega a cada uno. */
  hitos: HitoDelPlan[];
};

/**
 * Lo que muestran el gráfico y los hitos de una meta. Es presentación: usa las funciones de `lib/calculos` tal cual y solo
 * decide hasta qué mes se dibuja. El gráfico llega siempre hasta "Llegás", salvo que quede a más del triple de la fecha
 * (o a más de dos años después): ahí las barras de hoy no se verían.
 */
export function planDeMeta(meta: Meta, e: EstadoMeta, contexto: ContextoMeta, hoy: string): PlanMeta {
  const declaro = meta.aporteMensual > 0;
  const aporte = declaro ? meta.aporteMensual : e.aporteNecesario;
  const hastaFecha = mesesCalendario(hoy, meta.fechaObjetivo);
  const base = Math.max(1, Math.ceil(hastaFecha));
  // Sin un monto declarado el plan es justo el que llega en fecha: el mes sale del plan, no de comparar dos números iguales.
  const llega = e.cumplida ? 0 : declaro || e.aporteNecesario === 0 ? e.mesesConTuAporte : e.mesesRestantes > 0 ? e.mesesRestantes : null;

  const tope = Math.max(base * 3, base + 24);
  const llegaFuera = llega !== null && llega > tope;
  const horizonte = llega === null || llegaFuera ? base + Math.max(2, Math.round(base * 0.25)) : Math.max(base, llega);
  const serie = (meses: number) =>
    caminoMeta({
      saldo: e.saldo,
      aportado: e.aportado,
      aporte,
      tasaSaldo: tasaPorPeriodo(e.teaSaldo, 12),
      tasaAporte: tasaPorPeriodo(e.teaPlan, 12),
      objetivoHoy: e.objetivoHoy,
      inflacionMensual: meta.moneda === "ARS" ? contexto.inflacionMensual : 0,
      meses,
    });

  const completo = e.cumplida ? [] : serie(Math.max(horizonte, llega ?? 0));
  const hitos = hitosMeta(completo).map(({ proporcion, mes }) => {
    const listo = e.cumplida || e.avance >= proporcion;
    return { proporcion, listo, mes: listo ? null : proporcion === 1 ? llega : mes };
  });
  return { aporte, hastaFecha, llega, camino: completo.slice(0, horizonte + 1), llegaFuera, hitos };
}
