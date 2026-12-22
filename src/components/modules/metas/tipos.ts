import type { ContextoMeta } from "@/lib/calculos";
import type { AlternativaUI } from "@/lib/metas/instrumentos";
import type { ReferenciaMeta } from "@/lib/metas/supuestos";

/** Todo lo de hoy que necesita una meta para mostrarse. */
export type DatosDeHoy = {
  hoy: string;
  contexto: ContextoMeta;
  referencia: ReferenciaMeta;
  /** Dólar MEP de hoy (venta), para las equivalencias. */
  mep: number | null;
  /** Índice de precios a una fecha (null si no hay IPC). */
  nivel: ((fecha: string) => number | null) | null;
  /** La mejor opción de cada tipo, para comparar dónde poner lo de cada mes. */
  alternativas: AlternativaUI[];
};
