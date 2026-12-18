import type { EstadoDato, Fuente } from "@/lib/data/types";
import { enumerar, fechaCorta } from "@/lib/format";
import { cn } from "@/lib/cn";
import { EstadoDiscreto } from "./estado-dato";

const ETIQUETA: Record<EstadoDato, string> = {
  live: "En vivo",
  delayed: "Demorado 20 min",
  close: "Cierre",
  stale: "Desactualizado",
  sample: "Datos de ejemplo",
};

/** Interacción firma 9: punto de 6 px; el halo late una sola vez cuando el punto aparece o llega un dato nuevo (regla: nada en loop). */
export function PuntoVivo({ estado = "live", className }: { estado?: EstadoDato; className?: string }) {
  const color = estado === "live" ? "bg-gain" : estado === "delayed" || estado === "sample" || estado === "stale" ? "bg-warn" : "bg-text-3";
  return (
    <span className={cn("relative inline-flex size-1.5 shrink-0", className)} aria-hidden>
      {estado === "live" && <span className={cn("absolute inset-0 rounded-full animate-pulso", color)} />}
      <span className={cn("relative inline-flex size-1.5 rounded-full", color)} />
    </span>
  );
}

/** Punto + estado con texto: "En vivo" / "Demorado 20 min" / "Cierre 16 nov". Solo donde el estado es el contenido (la escena de fuentes del Inicio); en el resto va `EstadoDiscreto`. */
export function FreshnessBadge({ estado, asOf, className }: { estado: EstadoDato; asOf?: string | null; className?: string }) {
  const texto = estado === "close" && asOf ? `Cierre ${fechaCorta(asOf)}` : estado === "stale" && asOf ? `Último dato: ${fechaCorta(asOf)}` : ETIQUETA[estado];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-micro whitespace-nowrap", (estado === "sample" || estado === "stale") && "text-warn", className)}>
      <PuntoVivo estado={estado} />
      {texto}
    </span>
  );
}

/**
 * Lo que queda al pie de cada dato. Desde el 18/11/2026 (pedido de los fundadores) las fuentes no se escriben en cada
 * widget: están en el pie del sitio y en /metodologia. Acá queda el estado, corto: un punto y "En vivo", "Demorado 20
 * min · 16:29" o "Cierre del 18 nov".
 *
 * `conFuente` (17/12/2026, para quien llega desde Google): una sola línea por página que además dice de dónde sale el
 * dato y de qué día es. Va en la nota principal de la página, nunca en más de una. `metodologia` y `children` se
 * mantienen para no cambiar cada pantalla, pero no se muestran.
 */
export function SourceNote({
  fuentes,
  conFuente = false,
  actualizado,
  estado,
  className,
}: {
  fuentes: Pick<Fuente, "name" | "url">[];
  conFuente?: boolean;
  actualizado?: string | null;
  estado?: EstadoDato;
  metodologia?: string | false;
  className?: string;
  children?: React.ReactNode;
}) {
  if (!estado) return null;
  // "Cierre del 17 dic" ya trae el día; "En vivo" y "Demorado" traen, como mucho, la hora.
  const dia = actualizado && (estado === "live" || estado === "delayed") ? actualizado : null;
  return (
    <p className={cn("flex flex-wrap items-center gap-x-1.5", className)}>
      <EstadoDiscreto estado={estado} asOf={actualizado} />
      {conFuente && (
        <span className="text-micro">
          {dia && (
            <>
              · <time dateTime={dia}>{fechaCorta(dia, true)}</time>{" "}
            </>
          )}
          · Fuente: {enumerar(fuentes.map((f) => f.name))}
        </span>
      )}
    </p>
  );
}
