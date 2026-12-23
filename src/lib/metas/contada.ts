import type { FechaISO, InstrumentoMeta, Meta } from "@/lib/calculos";
import { DOLARES_GUARDADOS, SIN_INVERTIR } from "./instrumentos";

/**
 * Una meta contada con palabras ("un viaje a Brasil en 8 meses, cuesta US$ 800") y ya pasada a datos. Rindecito solo
 * entiende el texto: la cuenta la hace la página, con la misma fórmula que el formulario.
 */
export type MetaContada = {
  nombre: string;
  moneda: Meta["moneda"];
  /** Lo que cuesta hoy, en la moneda de la meta. */
  objetivo: number;
  fechaObjetivo: FechaISO;
  /** Lo que ya tiene juntado (0 si no lo dijo). */
  ahorrado: number;
  /**
   * Dónde dijo que pone la plata. Vacío: no lo dijo. Varios: ahí hay más de una opción (el fondo y la caución de un
   * broker) y elige la persona. De tipo "otro" con tasa 0: lo nombró, pero no sabemos cuánto paga.
   */
  lugares: InstrumentoMeta[];
};

/** Lo nombró, pero no tenemos su tasa y tampoco la dijo. */
export const faltaLaTasa = (l: InstrumentoMeta | null) => l?.tipo === "otro" && l.tea === 0;

/**
 * El lugar con el que arranca la cuenta: el que dijo al contarla; si no dijo ninguno, el que ya había elegido
 * (`elegido`). null = no lo sabemos, y no se supone nada.
 */
export function lugarInicialDe(c: MetaContada, elegido: InstrumentoMeta | null): InstrumentoMeta | null {
  if (c.lugares.length === 1) return c.lugares[0]!;
  if (c.lugares.length > 1) return c.lugares.find((l) => l.id === elegido?.id) ?? null;
  return c.moneda === "ARS" ? elegido : null;
}

/** La meta lista para mostrar o guardar. Lo ya juntado está en el mismo lugar, salvo que después diga otra cosa. */
export function metaDesde(c: MetaContada, lugar: InstrumentoMeta | null, hoy: FechaISO): Meta {
  const conTasa = faltaLaTasa(lugar) ? null : lugar;
  const quieta = c.moneda === "ARS" ? SIN_INVERTIR : DOLARES_GUARDADOS;
  return {
    id: "borrador",
    nombre: c.nombre,
    moneda: c.moneda,
    objetivo: c.objetivo,
    fechaObjetivo: c.fechaObjetivo,
    aporteMensual: 0,
    teaManual: null,
    lugar: conTasa,
    creada: hoy,
    aportes: c.ahorrado > 0 ? [{ id: "inicial", fecha: hoy, monto: c.ahorrado, instrumento: conTasa ?? quieta }] : [],
    ajustes: [],
  };
}

/** Un borrador pasa a meta guardada: ids propios y el momento en que se cargó. */
export function paraGuardar(borrador: Meta): Meta {
  const cargado = new Date().toISOString();
  return { ...borrador, id: crypto.randomUUID(), aportes: borrador.aportes.map((a) => ({ ...a, id: crypto.randomUUID(), cargado })) };
}
