"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Renglón plegable que ya contesta: el título a la izquierda y la respuesta corta a la derecha ("Mes a mes → Llegás en
 * ago 2027"). Abrirlo es para ver el detalle, no para enterarse. Van uno debajo del otro, separados por una línea.
 */
export function Renglon({ titulo, respuesta, abiertoInicial = false, children }: { titulo: string; respuesta?: ReactNode; abiertoInicial?: boolean; children: ReactNode }) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const id = useId();
  return (
    <section className="border-b border-border">
      <h2>
        <button
          type="button"
          aria-expanded={abierto}
          aria-controls={id}
          onClick={() => setAbierto(!abierto)}
          className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left"
        >
          <span className="shrink-0 font-display text-[17px] font-semibold tracking-[-0.01em] lg:text-[19px]">{titulo}</span>
          <span className="flex min-w-0 items-center gap-2 text-chico text-text-2">
            {respuesta && <span className="tabular min-w-0 text-right text-balance">{respuesta}</span>}
            <ChevronDown aria-hidden strokeWidth={1.75} className={cn("size-5 shrink-0 text-text-3 transition-transform duration-(--duration-base) ease-(--ease-standard)", abierto && "rotate-180")} />
          </span>
        </button>
      </h2>
      <div id={id}>
        <AnimatePresence initial={false}>
          {abierto && (
            <m.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }} className="pt-1 pb-7">
              {children}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
