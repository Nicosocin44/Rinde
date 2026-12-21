import type { OpcionPesos } from "@/lib/data/types";
import { mejoresDelDia } from "@/lib/rankings/pesos";

/** La opción en pesos sin plazo que más rinde hoy. Es el supuesto del plan de las metas en pesos. */
export type ReferenciaMeta = { nombre: string; tea: number } | null;

export type SupuestosMeta = {
  referencia: ReferenciaMeta;
  /** Inflación mensual esperada (fracción), sacada del REM de los próximos 12 meses. */
  inflacionMensual: number | null;
  inflacionAnual: number | null;
};

/**
 * Los supuestos de hoy para una meta de ahorro: la mejor opción sin plazo (con tope de al menos $ 1 M) y la inflación
 * esperada del REM pasada a mensual. Los usan la página de Metas y Rindecito, así los dos dan la misma cuenta.
 */
export function supuestosMeta(opciones: OpcionPesos[] | null, inflacionAnual: number | null | undefined): SupuestosMeta {
  const mejor = opciones ? mejoresDelDia(opciones).liquida : null;
  const anual = inflacionAnual ?? null;
  return {
    referencia: mejor ? { nombre: mejor.nombre, tea: mejor.tea } : null,
    inflacionMensual: anual ? (1 + anual) ** (1 / 12) - 1 : null,
    inflacionAnual: anual,
  };
}
