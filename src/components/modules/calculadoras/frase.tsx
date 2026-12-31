"use client";

import { ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useTextoMonto, useTextoNumero } from "@/components/ui/money-input";
import { cn } from "@/lib/cn";

/**
 * La cuenta escrita como una frase, con huecos que se tocan: "Pongo [$ 1.000.000] a [30 días] al [24,25 %] anual".
 * Reemplaza al formulario de campos apilados: se lee de corrido, entra en la primera pantalla del celular y deja la
 * respuesta a la vista mientras se escribe.
 */
export function Frase({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="font-display text-[24px] leading-[46px] font-semibold tracking-[-0.025em] text-pretty lg:text-[32px] lg:leading-[60px] lg:tracking-[-0.03em]"
    >
      {children}
    </div>
  );
}

/**
 * El hueco: teñido con el color de la calculadora y, al tocarlo, del color pleno. `cola` es el signo que sigue (coma o
 * punto): va pegado, para que nunca empiece un renglón.
 */
export function Hueco({ cola, children, lista = false, abierto = false }: { cola?: string; children: ReactNode; lista?: boolean; abierto?: boolean }) {
  return (
    <span className="whitespace-nowrap">
      <span
        data-abierto={abierto || undefined}
        className={cn(
          "hueco relative inline-flex h-[1.42em] items-center rounded-[0.38em] px-[0.34em] align-middle leading-none font-bold tabular-nums",
          "transition-colors duration-(--duration-short) ease-(--ease-standard)",
          // La zona que se toca llega a los 44 px, aunque el hueco se vea más bajo.
          "after:absolute after:inset-x-0 after:-inset-y-1.5 after:-z-10",
          lista ? "cursor-pointer" : "cursor-text",
        )}
      >
        {children}
      </span>
      {cola}
    </span>
  );
}

/** Un campo que mide lo que mide su texto: el texto invisible fija el ancho y el campo va encima. */
function CampoJusto({ texto, id, ...props }: { texto: string; id: string } & Omit<React.ComponentProps<"input">, "value" | "id">) {
  return (
    <span className="relative inline-grid">
      <span aria-hidden className="invisible whitespace-pre">
        {texto || "0"}
      </span>
      <input
        {...props}
        id={id}
        value={texto}
        placeholder="0"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        onFocus={(e) => e.currentTarget.select()}
        className="absolute inset-0 w-full min-w-0 bg-transparent p-0 text-inherit outline-none placeholder:text-text-3"
      />
    </span>
  );
}

export function HuecoMonto({ etiqueta, valor, onChange, moneda = "$", cola }: { etiqueta: string; valor: number; onChange: (v: number) => void; moneda?: string; cola?: string }) {
  const id = useId();
  const campo = useTextoMonto({ valor, onChange });
  return (
    <Hueco cola={cola}>
      <label htmlFor={id} className="inline-flex cursor-text items-center">
        <span className="sr-only">{etiqueta}, en</span>
        <span className="mr-[0.22em] font-semibold">{moneda}</span>
      </label>
      <CampoJusto id={id} texto={campo.mostrado} onChange={(e) => campo.alEscribir(e.target.value)} onBlur={campo.alSalir} />
    </Hueco>
  );
}

export function HuecoNumero({
  etiqueta,
  valor,
  onChange,
  sufijo,
  min,
  max,
  paso,
  decimales = 0,
  cola,
}: {
  etiqueta: string;
  valor: number;
  onChange: (v: number) => void;
  sufijo: string;
  min?: number;
  max?: number;
  paso?: number;
  decimales?: number;
  cola?: string;
}) {
  const id = useId();
  const campo = useTextoNumero({ valor, onChange, min, max, paso, decimales });
  return (
    <Hueco cola={cola}>
      <CampoJusto id={id} texto={campo.mostrado} aria-label={`${etiqueta}, en ${sufijo === "%" ? "porcentaje" : sufijo}`} onChange={(e) => campo.alEscribir(e.target.value)} onBlur={campo.alSalir} onKeyDown={campo.alTeclear} />
      <label htmlFor={id} aria-hidden className="ml-[0.22em] cursor-text font-semibold">
        {sufijo}
      </label>
    </Hueco>
  );
}

/**
 * Un hueco para elegir de una lista. La lista es la del sistema (en el celular, la rueda de siempre): va transparente
 * encima del texto, así el hueco mide lo que dice la opción elegida y no la más larga.
 */
export function HuecoLista<T extends string | number>({ etiqueta, valor, onChange, opciones, cola }: { etiqueta: string; valor: T; onChange: (v: T) => void; opciones: readonly { valor: T; etiqueta: string }[]; cola?: string }) {
  return (
    <Hueco cola={cola} lista>
      <span aria-hidden>{opciones.find((o) => o.valor === valor)?.etiqueta}</span>
      <ChevronDown aria-hidden strokeWidth={2.5} className="ml-[0.16em] size-[0.62em] shrink-0" />
      <select
        aria-label={etiqueta}
        value={valor}
        onChange={(e) => onChange(opciones[e.target.selectedIndex]!.valor)}
        className="absolute inset-x-0 -inset-y-1.5 w-full cursor-pointer appearance-none bg-surface text-[16px] text-text opacity-0"
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
    </Hueco>
  );
}
