"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Migas } from "@/components/ui/datos-estructurados";
import type { Seccion } from "@/config/paginas";
import { cn } from "@/lib/cn";
import { useShell } from "./shell-context";

/** Al scrollear, cuando el título sale de la pantalla, pasa a la barra de arriba (en el celular). */
export function useTituloCompacto<T extends HTMLElement>(titulo: string) {
  const ref = useRef<T>(null);
  const { setTituloCompacto } = useShell();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setTituloCompacto(e && !e.isIntersecting && e.boundingClientRect.top < 0 ? titulo : null), {
      rootMargin: "-52px 0px 0px 0px",
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      setTituloCompacto(null);
    };
  }, [titulo, setTituloCompacto]);
  return ref;
}

/**
 * Encabezado de página: título grande estilo iOS que, en mobile, se colapsa a la barra superior al scrollear.
 */
export function PageHeader({
  titulo,
  ticker,
  bajada,
  acciones,
  eyebrow,
  seccion,
  className,
}: {
  titulo: string;
  /**
   * En los encabezados que comparten varias páginas (Dólar, Pesos, Mercados, Calculadoras): qué página es cada una, para
   * que cada una tenga su h1. Las que muestran su propio título más abajo dejan este como texto común.
   */
  seccion?: Seccion;
  /** En las fichas: el ticker al lado del nombre, más suave ("Nvidia NVDA"). No se repite si el nombre ya lo dice (AMD). */
  ticker?: string;
  bajada?: ReactNode;
  acciones?: ReactNode;
  eyebrow?: ReactNode;
  className?: string;
}) {
  const ref = useTituloCompacto<HTMLHeadingElement & HTMLParagraphElement>(titulo);
  const pathname = usePathname();
  const pagina = seccion?.paginas[pathname];
  const Titulo = seccion && !pagina?.h1 ? "p" : "h1";

  return (
    <div className={cn("flex flex-col gap-4 pt-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:pt-14", className)}>
      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        {seccion && pagina && pathname !== seccion.href && <Migas pasos={[{ nombre: seccion.nombre, href: seccion.href }, { nombre: pagina.nombre, href: pathname }]} />}
        {eyebrow && <div className="text-chico text-text-3">{eyebrow}</div>}
        <Titulo ref={ref} className="text-h1 text-balance">
          {titulo}
          {pagina?.h1 && <span className="sr-only">: {pagina.h1}</span>}
          {ticker && !titulo.toUpperCase().split(/[\s()]+/).includes(ticker) && <span className="text-text-3"> {ticker}</span>}
        </Titulo>
        {bajada && <div className="max-w-2xl text-bajada">{bajada}</div>}
      </div>
      {acciones && <div className="flex shrink-0 items-center gap-2">{acciones}</div>}
    </div>
  );
}
