"use client";

import { Camera, ChevronRight, FileSpreadsheet, PencilLine } from "lucide-react";
import type { ComponentType } from "react";

/** Las tres formas de cargar la cartera. */
export type Via = "foto" | "archivo" | "mano";

const OPCIONES: { via: Via; Icono: ComponentType<{ className?: string; strokeWidth?: number }>; titulo: string; texto: string; pro?: boolean }[] = [
  { via: "foto", Icono: Camera, titulo: "Foto de lo que tenés", texto: "Sacale una foto o una captura a la pantalla de tu broker. Cargamos cada cosa que aparece: cuánto tenés y cuánto pagaste.", pro: true },
  { via: "archivo", Icono: FileSpreadsheet, titulo: "Archivo de tus movimientos", texto: "El Excel o CSV que bajás de tu broker. Ves cada compra y cada venta: qué día fue, a qué precio y cuánto pagaste." },
  { via: "mano", Icono: PencilLine, titulo: "A mano", texto: "Una compra, un plazo fijo, tu billetera o tus dólares, de a uno." },
];

/** Cómo querés cargarla: qué subís en cada camino y qué ves después. */
export function OpcionesDeCarga({ onElegir }: { onElegir: (via: Via) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {OPCIONES.map(({ via, Icono, titulo, texto, pro }) => (
          <li key={via}>
            <button
              type="button"
              onClick={() => onElegir(via)}
              data-testid={`cargar-${via}`}
              className="presionable flex w-full items-center gap-4 rounded-(--radius-card) border border-border bg-surface p-4 text-left transition-colors hover:border-border-strong sm:p-5"
            >
              <Icono aria-hidden strokeWidth={1.5} className="size-6 shrink-0 self-start" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-display text-[18px] leading-6 font-semibold tracking-[-0.01em]">{titulo}</span>
                  {pro && <span className="rounded-full border border-border-strong px-2 text-[12px] leading-5 font-medium text-text-2">Rinde Pro</span>}
                </span>
                <span className="text-chico text-text-2 text-pretty">{texto}</span>
              </span>
              <ChevronRight aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-text-3" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-chico text-text-2">Podés usar la foto y el archivo: no contamos nada dos veces.</p>
    </div>
  );
}
