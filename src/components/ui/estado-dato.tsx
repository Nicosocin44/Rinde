import type { EstadoDato } from "@/lib/data/types";
import { fechaCorta, hora } from "@/lib/format";
import { cn } from "@/lib/cn";

/** "En vivo", "Demorado 20 min · 16:29", "Cierre del 18 nov", "Desactualizado: último dato del 15 nov, 14:10". */
export function textoEstado(estado: EstadoDato, asOf?: string | null, sinFecha = false): string {
  switch (estado) {
    case "live":
      return "En vivo";
    case "delayed":
      return asOf && asOf.length > 10 ? `Demorado 20 min · ${hora(asOf)}` : "Demorado 20 min";
    case "close":
      if (sinFecha) return "Último cierre";
      return asOf ? `Cierre del ${fechaCorta(asOf)}` : "Cierre del día";
    case "stale":
      return asOf ? `Desactualizado: último dato del ${fechaCorta(asOf)}${asOf.length > 10 ? `, ${hora(asOf)}` : ""}` : "Desactualizado";
    case "sample":
      return "Datos de ejemplo";
  }
}

/** "Último dato: 23 dic, 17:00". Para un valor que no es de ahora entre otros que sí. */
export const textoUltimoDato = (asOf: string): string => `Último dato: ${fechaCorta(asOf)}, ${hora(asOf)}`;

const COLOR: Record<EstadoDato, string> = { live: "bg-gain", delayed: "bg-warn", sample: "bg-warn", stale: "bg-warn", close: "bg-current opacity-60" };

/**
 * Estado del dato, corto (pedido de los fundadores, 18/11/2026: sin notas de fuente, pero el punto solo no se entiende):
 * un punto de color y dos o tres palabras. Toma el color del texto que lo rodea, así funciona también sobre las láminas
 * de color del Inicio.
 *
 * `sinFecha` (Inicio): "Último cierre" en vez de "Cierre del 18 nov". Google le pone a la página, en los resultados, la
 * fecha que encuentra escrita: la del día en que pasó, que después queda vieja. Un dato desactualizado sí dice de cuándo es.
 */
export function EstadoDiscreto({ estado, asOf, sinFecha, className }: { estado: EstadoDato; asOf?: string | null; sinFecha?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-micro whitespace-nowrap", className)}>
      <span className={cn("inline-flex size-1.5 shrink-0 rounded-full", COLOR[estado])} aria-hidden />
      {textoEstado(estado, asOf, sinFecha)}
    </span>
  );
}
