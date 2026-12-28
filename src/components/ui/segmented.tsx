"use client";

import { LayoutGroup, m } from "motion/react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type OpcionSegmento<T extends string> = { valor: T; etiqueta: ReactNode; ariaLabel?: string };

/**
 * Control segmentado: para filtrar o cambiar lo que se ve sin salir de la pantalla. Interacción firma 2: el "thumb" viaja
 * con spring-ui (layoutId compartido). El thumb es claro, no negro: el color pleno queda para los botones.
 * Teclado: flechas izquierda/derecha, Inicio y Fin.
 *
 * `estilo="linea"`: texto sobre una línea, con la elegida en negrita y subrayada, como las solapas de sección (Solapa).
 * Es para listas largas de categorías (los sectores de los CEDEARs); los controles de dos o tres opciones van en el riel.
 */
export function SegmentedControl<T extends string>({
  opciones,
  valor,
  onChange,
  etiqueta,
  tamano = "md",
  className,
  ancho = "auto",
  estilo = "riel",
}: {
  opciones: OpcionSegmento<T>[];
  valor: T;
  onChange: (v: T) => void;
  /** Nombre accesible del grupo. */
  etiqueta: string;
  tamano?: "sm" | "md";
  className?: string;
  ancho?: "auto" | "lleno";
  estilo?: "riel" | "linea";
}) {
  const linea = estilo === "linea";
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const indice = Math.max(0, opciones.findIndex((o) => o.valor === valor));

  const mover = (e: KeyboardEvent) => {
    let siguiente = indice;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") siguiente = (indice + 1) % opciones.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") siguiente = (indice - 1 + opciones.length) % opciones.length;
    else if (e.key === "Home") siguiente = 0;
    else if (e.key === "End") siguiente = opciones.length - 1;
    else return;
    e.preventDefault();
    onChange(opciones[siguiente]!.valor);
    refs.current[siguiente]?.focus();
  };

  return (
    <LayoutGroup id={id}>
      <div
        role="radiogroup"
        aria-label={etiqueta}
        onKeyDown={mover}
        className={cn(
          "relative inline-flex items-stretch",
          linea ? "isolate h-11 after:absolute after:inset-x-3 after:bottom-0 after:-z-10 after:h-px after:bg-border" : "rounded-(--radius-control) bg-surface-2 p-[3px]",
          ancho === "lleno" && "flex w-full",
          !linea && (tamano === "sm" ? "h-8.5" : "h-10.5"),
          className,
        )}
      >
        {opciones.map((o, i) => {
          const activo = o.valor === valor;
          return (
            <button
              key={o.valor}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={activo}
              aria-label={o.ariaLabel}
              data-label={linea && typeof o.etiqueta === "string" ? o.etiqueta : undefined}
              tabIndex={activo ? 0 : -1}
              onClick={() => onChange(o.valor)}
              className={cn(
                "relative z-0 flex items-center justify-center whitespace-nowrap",
                "transition-colors duration-(--duration-short) ease-(--ease-standard)",
                ancho === "lleno" && "min-w-0 flex-1",
                linea
                  ? // El duplicado invisible del texto en negrita reserva el ancho: al elegir otra, las demás no se corren.
                    cn("flex-col px-3 text-[14px] focus-visible:-outline-offset-2 after:invisible after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]", activo ? "font-semibold text-text" : "font-medium text-text-2 hover:text-text")
                  : cn(
                      // La zona que se toca llega hasta el borde del control: 44 px en el tamaño normal.
                      "rounded-[8px] font-medium after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:outline-offset-0",
                      tamano === "sm" ? "px-3 text-[13px]" : ancho === "lleno" ? "px-2 text-[14px] sm:px-4" : "px-4 text-[14px]",
                      activo ? "font-semibold text-text" : "text-text-2 hover:text-text",
                    ),
              )}
            >
              {activo && (
                <m.span
                  layoutId="thumb"
                  className={linea ? "absolute inset-x-3 bottom-0 h-[3px] bg-inverse" : "absolute inset-0 -z-10 rounded-[8px] bg-thumb shadow-(--shadow-thumb)"}
                  transition={{ type: "spring", stiffness: 420, damping: 36, mass: 1 }}
                />
              )}
              <span className="relative">{o.etiqueta}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
