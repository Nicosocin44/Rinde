"use client";

import { Search } from "lucide-react";
import { LayoutGroup, m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navPrincipal } from "@/config/site";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { rutaActiva } from "@/lib/rutas";
import { useEsconderAlBajar } from "@/lib/use-esconder-al-bajar";
import { useArranco, useEsDesktop } from "@/lib/use-media";
import { BotonCuenta } from "./boton-cuenta";
import { ToggleModo, ToggleTema } from "./preferencias-controles";
import { useShell } from "./shell-context";
import { Wordmark } from "./wordmark";

/**
 * Barra superior: una cápsula flotante y translúcida, separada de los bordes. La sección activa tiene una
 * píldora de fondo que se desliza entre ítems. Al scrollear, la cápsula se compacta y gana sombra.
 * Mientras se baja leyendo se esconde (junto con las solapas de la sección) y vuelve apenas se scrollea para arriba.
 */
export function TopNav() {
  const pathname = usePathname();
  const { setPaletaAbierta, tituloCompacto: tituloDeLaPagina } = useShell();
  // Si se baja antes de que la barra arranque, el título ya cambió y no coincide con lo que mandó el servidor: espera.
  const tituloCompacto = useArranco() ? tituloDeLaPagina : null;
  // En mobile no montamos la nav de escritorio ni sus controles: ahorra mediciones de layout en celulares.
  const esDesktop = useEsDesktop();
  const [scrolleado, setScrolleado] = useState(false);
  const cabecera = useRef<HTMLElement>(null);
  // Se esconde recién pasado el doble de su alto: arriba de todo, siempre a la vista.
  const oculta = useEsconderAlBajar(cabecera, () => window.scrollY > (cabecera.current?.offsetHeight ?? 80) * 2);

  useEffect(() => {
    const alScrollear = () => setScrolleado(window.scrollY > 8);
    alScrollear();
    window.addEventListener("scroll", alScrollear, { passive: true });
    return () => window.removeEventListener("scroll", alScrollear);
  }, []);

  return (
    <header
      ref={cabecera}
      data-oculta={oculta || undefined}
      className={cn(
        "sticky top-0 z-40 px-3 pt-3 transition-[translate] duration-(--duration-short) ease-(--ease-standard) motion-reduce:transition-none lg:px-6 lg:pt-4",
        // Escondida: sube fuera de la pantalla (con margen para la sombra) y no se puede tocar.
        oculta && "pointer-events-none -translate-y-[calc(100%+24px)]",
      )}
    >
      {/* El nombre de la transición va en el mismo elemento que desenfoca: en el de afuera, lo aísla del fondo y no desenfoca nada. */}
      <div
        style={{ viewTransitionName: "barra-superior" }}
        className={cn(
          "vidrio mx-auto flex max-w-[1240px] items-center justify-between gap-4 rounded-full border border-border pr-2 pl-5 transition-[height,box-shadow,background-color] duration-(--duration-base) ease-(--ease-standard)",
          scrolleado ? "h-14 shadow-(--shadow-overlay)" : "h-14 lg:h-16",
        )}
      >
        <div className="relative flex min-w-0 flex-1 items-center lg:flex-none">
          <Wordmark className={cn("transition-opacity duration-(--duration-short) lg:opacity-100", tituloCompacto && "opacity-0 lg:opacity-100")} />
          {/* Título compacto estilo iOS: aparece cuando el título grande sale de pantalla (solo mobile). */}
          <span
            aria-hidden={!tituloCompacto}
            className={cn(
              "pointer-events-none absolute inset-x-0 inset-y-0 flex items-center font-display text-[18px] font-bold tracking-[-0.02em] transition-[opacity,transform] duration-(--duration-short) lg:hidden",
              tituloCompacto ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
            )}
          >
            <span className="truncate">{tituloCompacto}</span>
          </span>
        </div>

        {esDesktop && (
          <nav aria-label="Principal" className="hidden lg:block">
            <LayoutGroup id="nav">
              <ul className="flex items-center">
                {navPrincipal.map((item) => {
                  const activo = rutaActiva(pathname, item.seccion ?? item.href);
                  return (
                    // En pantallas medianas "Inicio" se esconde (el logo ya lleva al inicio) para que entren todas las secciones.
                    <li key={item.href} className={item.href === "/" ? "hidden xl:block" : undefined}>
                      <Link
                        href={item.href}
                        aria-current={activo ? "page" : undefined}
                        className={cn(
                          "relative z-0 flex h-10 items-center rounded-full px-3 text-[15px] xl:px-4 font-medium transition-colors duration-(--duration-short)",
                          activo ? "text-on-inverse" : "text-text-2 hover:text-text",
                        )}
                      >
                        {activo && (
                          <m.span
                            layoutId="pildora-nav"
                            className="absolute inset-0 -z-10 rounded-full bg-inverse"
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
            className="hidden h-10 items-center gap-2 rounded-full pr-2 pl-3.5 text-[14px] text-text-3 transition-colors hover:bg-surface-2 hover:text-text-2 xl:flex"
          >
            <Search className="size-[15px]" />
            <span className="pr-2">Buscar</span>
          </button>
          <button
            type="button"
            aria-label="Buscar"
            onClick={() => setPaletaAbierta(true)}
            className="inline-flex size-10 items-center justify-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text xl:hidden"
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
            <ButtonLink href="/cartera" variante="primario" tamano="sm" flecha>
              Mi cartera
            </ButtonLink>
          </div>
        </div>
      </div>
    </header>
  );
}
