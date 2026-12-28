import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SiNoEntra } from "./si-no-entra";

/**
 * Escena de la historia (componente de servidor): un contenedor alto con un interior pegajoso (sticky)
 * de una pantalla. El movimiento lo pone `director`, un componente de cliente chico que conecta GSAP a
 * este HTML: así React no hidrata el contenido de la escena.
 *
 * Sin JavaScript o antes de hidratar, se ve el estado final (el HTML ya viene armado).
 * Si el contenido no entra en la pantalla (notebooks bajas), la escena fluye sin quedar fija: ver `SiNoEntra`.
 */
export function Escena({
  id,
  etiqueta,
  alto = 220,
  altoMobile,
  fijo = 100,
  topeFijo = 900,
  fluidoMobile = false,
  director,
  className,
  claseInterior,
  children,
}: {
  id?: string;
  etiqueta: string;
  /** Alto total del contenedor, en % de la pantalla (100 = sin recorrido extra). */
  alto?: number;
  altoMobile?: number;
  /**
   * Cuánto ocupa la escena mientras queda fija, en % de la pantalla, y su tope en px. Con poco contenido conviene menos
   * de 100: lo que sobra es aire entre una sección y la otra. El recorrido de la animación no cambia.
   */
  fijo?: number;
  topeFijo?: number;
  /** En mobile, sin interior pegajoso: el contenido fluye y la coreografía se reparte en su recorrido. */
  fluidoMobile?: boolean;
  director: ReactNode;
  className?: string;
  claseInterior?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-label={etiqueta}
      data-escena
      data-fluido={fluidoMobile ? "true" : undefined}
      data-fijo={fijo}
      data-tope={topeFijo}
      className={cn("escena h-(--alto-m) md:h-(--alto)", className)}
      style={{ "--fija": `min(${fijo}svh, ${topeFijo}px)`, "--alto": `calc(${alto - 100}svh + var(--fija))`, "--alto-m": `calc(${(altoMobile ?? alto) - 100}svh + var(--fija))` } as React.CSSProperties}
    >
      {/* Con fluidoMobile, lo que cambia en el celular está en globals.css (.escena[data-fluido]). */}
      <div className={cn("escena-interior", claseInterior)}>{children}</div>
      <SiNoEntra />
      {director}
    </section>
  );
}
