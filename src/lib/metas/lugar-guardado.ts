"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { InstrumentoMeta } from "@/lib/calculos/metas";
import { aInstrumento, type LugarConTasa } from "./donde";

/**
 * Dónde pone la plata la persona, recordado en su navegador: se dice una vez y queda para la próxima meta y para
 * Rindecito. No sale de su compu.
 */
const CLAVE = "rinde:lugar";
const oyentes = new Set<() => void>();

const leer = (): string | null => {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
};

export function recordarLugar(l: InstrumentoMeta | null) {
  try {
    if (l) localStorage.setItem(CLAVE, JSON.stringify(aInstrumento(l)));
    else localStorage.removeItem(CLAVE);
  } catch {
    // Sin localStorage no se recuerda: se elige de nuevo la próxima vez.
  }
  oyentes.forEach((f) => f());
}

const suscribir = (f: () => void) => {
  oyentes.add(f);
  window.addEventListener("storage", f);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", f);
  };
};

function interpretar(crudo: string | null, lugares: LugarConTasa[]): InstrumentoMeta | null {
  if (!crudo) return null;
  try {
    const x = JSON.parse(crudo) as Partial<InstrumentoMeta> | null;
    if (!x || typeof x.id !== "string" || typeof x.nombre !== "string" || typeof x.tipo !== "string" || typeof x.tea !== "number" || !Number.isFinite(x.tea)) return null;
    const hoy = lugares.find((l) => l.id === x.id);
    return aInstrumento(hoy ?? (x as InstrumentoMeta));
  } catch {
    return null;
  }
}

/** El lugar recordado, con su tasa de hoy. null si no eligió ninguno (y siempre null en el HTML del servidor). */
export function useLugarRecordado(lugares: LugarConTasa[]): InstrumentoMeta | null {
  const crudo = useSyncExternalStore(suscribir, leer, () => null);
  return useMemo(() => interpretar(crudo, lugares), [crudo, lugares]);
}
