import type { AlternativaMeta, InstrumentoMeta } from "@/lib/calculos/metas";
import type { OpcionPesos } from "@/lib/data/types";
import { mejorDeCadaTipo } from "@/lib/rankings/pesos";

/**
 * Dónde puede estar la plata de una meta. En pesos: los lugares de hoy con su tasa (`lugares-de-hoy.ts`), más "sin
 * invertir" y "otro" con una tasa a mano. En dólares: dólares guardados u otro con su rendimiento.
 */

export const SIN_INVERTIR: InstrumentoMeta = { id: "efectivo", nombre: "Sin invertir (efectivo o cuenta)", tipo: "efectivo", tea: 0 };
export const DOLARES_GUARDADOS: InstrumentoMeta = { id: "dolares", nombre: "Dólares guardados", tipo: "dolares", tea: 0 };

export const TIPOS_INSTRUMENTO: Record<string, string> = {
  billetera: "Billeteras",
  cuenta: "Cuentas remuneradas",
  fci: "Fondos de dinero",
  plazo_fijo: "Plazos fijos",
  caucion: "Caución",
  lecap: "Letras del Tesoro",
  efectivo: "Sin invertir",
  dolares: "Dólares",
  otro: "Otro",
};

/** Una alternativa para "¿dónde rinde más lo de cada mes?", con su liquidez para que se entienda qué implica. */
export type AlternativaUI = AlternativaMeta & { liquidez: OpcionPesos["liquidez"]; plazoDias: number | null; tope: number | null };

/** La mejor opción comparable de cada tipo (el mismo ranking neutral de la home: solo lee la tasa). */
export function alternativasParaMetas(opciones: OpcionPesos[]): AlternativaUI[] {
  return mejorDeCadaTipo(opciones).map((o) => ({
    id: o.id,
    nombre: o.tipo === "plazo_fijo" && o.plazoDias ? `${o.nombre} a ${o.plazoDias} días` : o.nombre,
    tipo: o.tipo,
    tea: o.tea,
    liquidez: o.liquidez,
    plazoDias: o.plazoDias,
    tope: o.tope,
  }));
}
