import type { OpcionPesos } from "@/lib/data/types";
import { mejoresDelDia } from "@/lib/rankings/pesos";

/** La opción en pesos sin plazo que más rinde hoy. Sirve para comparar: la cuenta de la meta sale del lugar de cada uno. */
export type ReferenciaMeta = { nombre: string; tea: number } | null;

export type SupuestosMeta = {
  referencia: ReferenciaMeta;
  /** Inflación mensual esperada (fracción), sacada del REM de los próximos 12 meses. */
  inflacionMensual: number | null;
  inflacionAnual: number | null;
};

/**
 * Lo de hoy para una meta de ahorro: la mejor opción sin plazo (con tope de al menos $ 1 M), para comparar, y la inflación
 * esperada del REM pasada a mensual. Lo usan la página de Metas y Rindecito, así los dos dan la misma cuenta.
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
