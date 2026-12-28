"use client";

import { Search } from "lucide-react";
import { LayoutGroup, m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { navPrincipal } from "@/config/site";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { rutaActiva } from "@/lib/rutas";
import { useEsconderAlBajar } from "@/lib/use-esconder-al-bajar";
import { useEsDesktop } from "@/lib/use-media";
import { BotonCuenta } from "./boton-cuenta";
import { ToggleModo, ToggleTema } from "./preferencias-controles";
import { useShell } from "./shell-context";
import { Wordmark } from "./wordmark";

/**
 * Barra superior: el borde de arriba de la pizarra, a todo el ancho y opaca. La sección activa se marca con una línea sol
 * que se desliza entre ítems (dónde estoy), distinta de un botón (qué puedo hacer).
 * Mientras se baja leyendo se esconde (junto con las solapas de la sección) y vuelve apenas se scrollea para arriba.
 */
export function TopNav() {
  const pathname = usePathname();
  const { setPaletaAbierta, tituloCompacto } = useShell();
  // En mobile no montamos la nav de escritorio ni sus controles: ahorra mediciones de layout en celulares.
  const esDesktop = useEsDesktop();
  const cabecera = useRef<HTMLElement>(null);
  // Se esconde recién pasado el doble de su alto: arriba de todo, siempre a la vista.
  const oculta = useEsconderAlBajar(cabecera, () => window.scrollY > (cabecera.current?.offsetHeight ?? 80) * 2);

  return (
    <header
      ref={cabecera}
      data-oculta={oculta || undefined}
      className={cn(
        "pizarra sticky top-0 z-40 border-b border-border bg-bg transition-[translate] duration-(--duration-short) ease-(--ease-standard) motion-reduce:transition-none",
        // Escondida: sube fuera de la pantalla y no se puede tocar.
        oculta && "pointer-events-none -translate-y-full",
      )}
      style={{ viewTransitionName: "barra-superior" }}
    >
      <div className="contenedor flex h-14 items-center justify-between gap-4 lg:h-15 lg:gap-8">
        <div className="relative flex min-w-0 flex-1 items-center lg:flex-none">
          <Wordmark className={cn("transition-opacity duration-(--duration-short) lg:opacity-100", tituloCompacto && "opacity-0 lg:opacity-100")} />
          {/* Título compacto estilo iOS: aparece cuando el título grande sale de pantalla (solo mobile). */}
          <span
            aria-hidden={!tituloCompacto}
            className={cn(
              "pointer-events-none absolute inset-x-0 inset-y-0 flex items-center text-[17px] font-semibold tracking-[-0.01em] transition-[opacity,transform] duration-(--duration-short) lg:hidden",
              tituloCompacto ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
            )}
          >
            <span className="truncate">{tituloCompacto}</span>
          </span>
        </div>

        {esDesktop && (
          <nav aria-label="Principal" className="hidden h-full lg:block">
            <LayoutGroup id="nav">
              <ul className="flex h-full items-stretch">
                {navPrincipal.map((item) => {
                  const activo = rutaActiva(pathname, item.seccion ?? item.href);
                  return (
                    // En pantallas medianas "Inicio" se esconde (el logo ya lleva al inicio) para que entren todas las secciones.
                    <li key={item.href} className={item.href === "/" ? "hidden xl:block" : undefined}>
                      <Link
                        href={item.href}
                        aria-current={activo ? "page" : undefined}
                        className={cn(
                          "relative flex h-full items-center px-3 text-[15px] font-medium transition-colors duration-(--duration-short) xl:px-3.5",
                          activo ? "text-text" : "text-text-2 hover:text-text",
                        )}
                      >
                        {activo && (
                          <m.span
                            layoutId="linea-nav"
                            className="absolute inset-x-3 -bottom-px h-[3px] bg-sol xl:inset-x-3.5"
                            transition={{ type: "spring", stiffness: 420, damping: 34, mass: 1 }}
                          />
                        )}
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>
          </nav>
        )}

        <div className="flex items-center justify-end gap-1 lg:flex-1 lg:gap-1.5">
          <button
            type="button"
            onClick={() => setPaletaAbierta(true)}
            className="hidden h-9 w-44 items-center gap-2 rounded-(--radius-control) border border-border bg-bg-raised px-3 text-[14px] text-text-2 transition-colors hover:border-border-strong hover:text-text xl:flex"
          >
            <Search className="size-[15px]" />
            <span>Buscar un activo</span>
          </button>
          <button
            type="button"
            aria-label="Buscar"
            onClick={() => setPaletaAbierta(true)}
            className="inline-flex size-10 items-center justify-center rounded-(--radius-control) text-text-2 hover:bg-surface-2 hover:text-text xl:hidden"
          >
            <Search className="size-[18px]" />
          </button>
          {esDesktop && (
            <div className="hidden lg:block">
              <ToggleModo />
            </div>
          )}
          <ToggleTema />
          {esDesktop && (
            <div className="hidden lg:block">
              <BotonCuenta />
            </div>
          )}
          <div className="hidden lg:block">
            <ButtonLink href="/cartera" variante="sol" tamano="sm">
              Mi cartera
            </ButtonLink>
          </div>
        </div>
      </div>
    </header>
  );
}
