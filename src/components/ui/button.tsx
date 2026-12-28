import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variante = "primario" | "secundario" | "fantasma" | "sol";
type Tamano = "sm" | "md" | "lg";

/**
 * Botones: rectángulos firmes de 10 px de radio, en el color de la pizarra (el principal) o en sol (uno solo por pantalla).
 * Al pasar el mouse cambian de tono, sin rellenos que suben; la flecha avanza 3 px. Al apretar, bajan a 0,98.
 */
const base =
  "group/boton inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-(--radius-control) font-semibold select-none " +
  "transition-[color,background-color,border-color,transform] duration-(--duration-micro) ease-(--ease-standard) active:scale-[0.98] " +
  "disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0";

const variantes: Record<Variante, string> = {
  primario: "bg-inverse text-on-inverse hover:bg-[color-mix(in_oklab,var(--c-inverse)_86%,var(--c-gain))]",
  sol: "bg-sol text-tinta hover:bg-[#ffd561]",
  secundario: "border border-border-strong bg-surface text-text hover:border-text-3 hover:bg-surface-2",
  fantasma: "text-text-2 hover:bg-surface-2 hover:text-text",
};

const tamanos: Record<Tamano, string> = {
  sm: "h-9 px-3.5 text-[14px]",
  md: "h-11 px-4.5 text-[15px]",
  lg: "h-12 px-6 text-[16px]",
};

/** Solo las clases (para enlaces externos u otros elementos). */
export function estiloBoton(variante: Variante = "secundario", tamano: Tamano = "md", extra?: string) {
  return cn(base, variantes[variante], tamanos[tamano], extra);
}

function Interior({ flecha, children }: { flecha?: boolean; children: ReactNode }) {
  return (
    <>
      {children}
      {flecha && <ArrowRight aria-hidden className="transition-transform duration-(--duration-short) ease-(--ease-standard) group-hover/boton:translate-x-[3px]" />}
    </>
  );
}

type PropsBoton = ComponentProps<"button"> & { variante?: Variante; tamano?: Tamano; flecha?: boolean };

export function Button({ variante = "secundario", tamano = "md", flecha, className, type = "button", children, ...props }: PropsBoton) {
  return (
    <button type={type} className={estiloBoton(variante, tamano, className)} {...props}>
      <Interior flecha={flecha}>{children}</Interior>
    </button>
  );
}

type PropsLink = ComponentProps<typeof Link> & { variante?: Variante; tamano?: Tamano; flecha?: boolean; children: ReactNode };

export function ButtonLink({ variante = "secundario", tamano = "md", flecha, className, children, ...props }: PropsLink) {
  return (
    <Link className={estiloBoton(variante, tamano, className)} {...props}>
      <Interior flecha={flecha}>{children}</Interior>
    </Link>
  );
}

/** Botón solo con ícono. Siempre con `aria-label`. */
export function IconButton({ className, ...props }: ComponentProps<"button"> & { "aria-label": string }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-(--radius-control) text-text-2 transition-[background-color,color,transform] duration-(--duration-short) active:scale-[0.96]",
        "hover:bg-surface-2 hover:text-text [&_svg]:size-[18px]",
        className,
      )}
      {...props}
    />
  );
}
