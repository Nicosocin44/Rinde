"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { FichaDelIndice } from "@/lib/fichas-del-sitio";

/**
 * Las fichas de una lista, de la A a la Z, plegadas en una línea. Las tablas muestran primero las más operadas y
 * el resto recién aparece con un botón: sin esto, a esas fichas no se llegaba por ningún link (tampoco Google).
 * Es un <details> del navegador: los links están en la página aunque esté cerrado.
 * Va con "use client" por el peso: así los datos viajan como una lista de nombres y no cada fila ya armada.
 */
export function IndiceFichas({ titulo, fichas }: { titulo: string; fichas: FichaDelIndice[] }) {
  return (
    <details className="group mt-8 border-y border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown aria-hidden className="size-5 shrink-0 text-text-3 transition-transform duration-(--duration-base) ease-(--ease-standard) group-open:rotate-180" />
      </summary>
      <ul className="grid gap-x-8 pb-6 sm:grid-cols-2 lg:grid-cols-3">
        {fichas.map((f) => (
          <li key={f.ticker}>
            {/* Sin precarga: al abrirlo se verían cientos de links a la vez. */}
            <Link href={`/activo/${f.ticker}`} prefetch={false} className="flex items-baseline justify-between gap-3 py-2 text-chico text-text-2 hover:text-text">
              <span className="truncate">{f.nombre}</span>
              <span className="font-mono text-[12px] text-text-3">{f.ticker}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
