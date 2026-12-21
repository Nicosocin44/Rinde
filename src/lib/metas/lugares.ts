import { d, type Tenencia } from "@/lib/calculos";

/** Un lugar donde está la plata de una meta, como se muestra: un solo número (lo que vale hoy) y si rinde o no. */
export type Lugar = {
  id: string;
  nombre: string;
  tipo: string;
  /** Lo que vale hoy (estimado o el valor real que cargó la persona). */
  valor: number;
  /** Lo que ganó (o perdió) contra lo que puso. 0 si no rinde. */
  ganancia: number;
  tea: number;
  rinde: boolean;
  /** true si el valor es nuestra estimación con la tasa, no lo que la persona copió de su app. */
  estimado: boolean;
};

export type ResumenLugares = {
  total: number;
  /** Lo que está en lugares que rinden. */
  rindiendo: number;
  ganancia: number;
  /** "nada", "todo" o "parte" de la plata rinde. */
  rinde: "nada" | "todo" | "parte";
};

/** Plata quieta: efectivo, cuenta sin interés o dólares guardados. Para la persona es lo mismo, así que va en una fila. */
const QUIETA = new Set(["efectivo", "dolares"]);

/** Cómo se llama un lugar para la persona: la plata quieta de una meta en dólares es "Dólares guardados", la cargue como la cargue. */
export function nombreDelLugar(instrumento: Tenencia["instrumento"], moneda: "ARS" | "USD"): string {
  if (instrumento.tea > 0 || !QUIETA.has(instrumento.tipo)) return instrumento.nombre;
  return moneda === "USD" ? "Dólares guardados" : "Sin invertir (efectivo o cuenta)";
}

/**
 * Dónde está la plata de una meta, para mostrar: un lugar por instrumento, con lo que no rinde (sin invertir y dólares
 * guardados) junto en una sola fila, y de mayor a menor. Los lugares que quedaron en cero (se sacó todo) no van.
 */
export function lugaresDeLaPlata(tenencias: Tenencia[], moneda: "ARS" | "USD"): Lugar[] {
  const lugares: Lugar[] = [];
  let quieta = d(0);
  let hayQuieta = false;
  for (const t of tenencias) {
    if (Math.abs(t.valor) < 0.5) continue;
    const rinde = t.instrumento.tea > 0;
    if (!rinde && QUIETA.has(t.instrumento.tipo)) {
      quieta = quieta.plus(t.valor);
      hayQuieta = true;
      continue;
    }
    lugares.push({
      id: t.instrumento.id,
      nombre: t.instrumento.nombre,
      tipo: t.instrumento.tipo,
      valor: t.valor,
      ganancia: rinde ? t.ganancia : 0,
      tea: t.instrumento.tea,
      rinde,
      estimado: rinde && !t.valorReal,
    });
  }
  if (hayQuieta && Math.abs(quieta.toNumber()) >= 0.5) {
    lugares.push({
      id: "sin-rendimiento",
      nombre: nombreDelLugar({ id: "", nombre: "", tipo: "efectivo", tea: 0 }, moneda),
      tipo: moneda === "USD" ? "dolares" : "efectivo",
      valor: quieta.toNumber(),
      ganancia: 0,
      tea: 0,
      rinde: false,
      estimado: false,
    });
  }
  return lugares.sort((a, b) => b.valor - a.valor);
}

/** El total, cuánto rinde y cuánto ganó, para la frase de arriba ("Tu plata no está rindiendo", "Rinden $ X de tus $ Y"). */
export function resumenLugares(lugares: Lugar[]): ResumenLugares {
  const total = lugares.reduce((s, l) => s.plus(l.valor), d(0));
  const rindiendo = lugares.filter((l) => l.rinde).reduce((s, l) => s.plus(l.valor), d(0));
  const ganancia = lugares.reduce((s, l) => s.plus(l.ganancia), d(0));
  const rinde = rindiendo.lte(0) ? "nada" : rindiendo.gte(total) ? "todo" : "parte";
  return { total: total.toNumber(), rindiendo: rindiendo.toNumber(), ganancia: ganancia.toNumber(), rinde };
}
