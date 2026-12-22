import { sinReinvertir, type Activo, type Movimiento } from "@/lib/calculos";
import { vencimientoLecap } from "@/lib/cartera/activos";
import type { AnalisisCartera } from "@/lib/cartera/valuacion";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { generarIdeas, type Idea } from "./reglas";

/**
 * Las ideas de una cartera ya analizada. La usan Mi cartera (en el navegador), el informe del domingo y los avisos por
 * mail (en el servidor): las tres dicen lo mismo. Puro.
 */
export function ideasDeCartera(e: {
  activos: Activo[];
  movimientos: Movimiento[];
  analisis: AnalisisCartera;
  precios: Pick<PreciosCartera, "mejores">;
  feriados: ReadonlySet<string>;
  objetivoPesos?: number | null;
}): Idea[] {
  const { analisis: a, precios } = e;
  const meses = a.inicio ? Math.round((Date.parse(a.hoy) - Date.parse(a.inicio)) / (30.44 * 86_400_000)) : 0;
  return generarIdeas({
    // Las letras importadas no traen el vencimiento: sale de nuestra tabla.
    posiciones: a.posiciones.map((p) => (p.activo.tipo === "lecap" && !p.activo.vencimiento ? { ...p, activo: { ...p.activo, vencimiento: vencimientoLecap(p.activo.ticker ?? "") } } : p)),
    total: a.totalArs,
    hoy: a.hoy,
    feriados: e.feriados,
    mejorLiquida: precios.mejores.liquida,
    mejorPlazoFijo30: precios.mejores.a30?.tipo === "plazo_fijo" ? precios.mejores.a30 : null,
    lecaps: precios.mejores.lecaps,
    rendimientoArs: a.rendimiento.ars?.twr?.toNumber() ?? null,
    inflacionPeriodo: a.benchmarks.ipc,
    mesesPeriodo: meses,
    objetivoPesos: e.objetivoPesos ? e.objetivoPesos / 100 : null,
    sinReinvertir: sinReinvertir(e.movimientos, new Map(e.activos.map((x) => [x.id, x])), a.hoy, a.mep),
  });
}
