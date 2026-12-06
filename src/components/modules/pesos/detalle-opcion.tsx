import { PartnerCTA } from "@/components/ui/partner-cta";
import type { OpcionPesos } from "@/lib/data/types";
import { fechaCorta, pesos, porcentaje } from "@/lib/format";
import { gananciaPeriodo } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { GARANTIA, LIQUIDEZ_OPCION } from "./etiquetas";

/**
 * El detalle de una opción en pesos (billetera, plazo fijo, fondo, letra…), en el panel que se abre al tocarla en las
 * tablas de las solapas de Pesos. Vivía en el comparador de Pesos, que se sacó (26/11/2026).
 */
export function DetalleOpcion({ o }: { o: OpcionPesos }) {
  const filas: [string, string][] = [
    ["TNA", porcentaje(o.tna, 2)],
    ["TEA", porcentaje(o.tea, 2)],
    ["TEM", porcentaje(o.tem, 2)],
    ["Liquidez", o.plazoDias && o.tipo !== "lecap" ? `Al vencimiento (${o.plazoDias} días)` : LIQUIDEZ_OPCION[o.liquidez]],
    ["Tope", o.tope ? pesos(o.tope) : "Sin tope"],
    ["Riesgo", o.riesgo.charAt(0).toUpperCase() + o.riesgo.slice(1)],
    ["Garantía", GARANTIA[o.garantia]],
    ["Dato del", fechaCorta(o.asOf, true)],
  ];
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-label">Con $ 1.000.000 ganás</p>
        <p className="tabular mt-1 text-cifra">
          {pesos(gananciaPeriodo(Math.min(1_000_000, o.tope ?? Infinity), o.tea, 30).toNumber())} <span className="text-[0.55em] font-medium text-text-2">por mes</span>
        </p>
      </div>
      <dl>
        {filas.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-6 border-b border-border py-3 last:border-0">
            <dt className="shrink-0 text-chico text-text-2">{k}</dt>
            <dd className={cn("text-right", k === "Garantía" ? "text-chico" : "tabular font-medium")}>{v}</dd>
          </div>
        ))}
      </dl>
      {o.condicion && <p className="rounded-(--radius-control) bg-surface-2 px-3.5 py-3 text-chico text-text-2">{o.condicion}</p>}
      <PartnerCTA proveedorId={o.proveedorId} nombre={o.nombre} />
      <p className="text-micro">Es una comparación, no una recomendación. Verificá la tasa vigente en la entidad antes de invertir.</p>
    </div>
  );
}
