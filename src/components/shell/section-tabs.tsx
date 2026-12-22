"use client";

import { LayoutGroup, m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useEsconderAlBajar } from "@/lib/use-esconder-al-bajar";

export type Solapa = { href: string; label: string };

/**
 * Si las solapas ya quedaron pegadas arriba: la marca (un div vacío justo antes) pasó la altura a la que quedan fijas.
 * La marca no se mueve con la animación de esconderse, así que la cuenta no depende de ella.
 */
function estanPegadas(barraEl: HTMLElement | null, marcaEl: HTMLElement | null): boolean {
  if (!barraEl || !marcaEl) return false;
  const estilo = getComputedStyle(barraEl);
  return marcaEl.getBoundingClientRect().top + parseFloat(estilo.marginTop) <= parseFloat(estilo.top) + 1;
}

/**
 * Solapas de sección: una fila subrayada, pegajosa debajo de la nav, con la línea que se desliza. No son botones ni
 * filtros (esos son el control segmentado): dicen en qué parte de la sección estás.
 * Son rutas reales (/pesos/lecaps): se pueden compartir, indexar y volver atrás.
 *
 * Mientras se baja leyendo, ya pegadas arriba, se esconden junto con la barra superior; vuelven apenas se scrollea
 * para arriba (useEsconderAlBajar).
 */
export function SectionTabs({ solapas, etiqueta, sinSolapa = [] }: { solapas: Solapa[]; etiqueta: string; /** Páginas de la sección que no son de ninguna solapa (con las que cuelgan de ellas): ahí no se marca ninguna. */ sinSolapa?: string[] }) {
  const pathname = usePathname();
  const activa = sinSolapa.some((p) => pathname === p || pathname.startsWith(`${p}/`))
    ? undefined
    : ([...solapas].sort((a, b) => b.href.length - a.href.length).find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`))?.href ?? solapas[0]?.href);
  const contenedor = useRef<HTMLDivElement>(null);
  const primera = useRef(true);
  const barra = useRef<HTMLDivElement>(null);
  const marca = useRef<HTMLDivElement>(null);
  // Se pueden esconder recién cuando quedaron pegadas.
  const oculta = useEsconderAlBajar(barra, () => estanPegadas(barra.current, marca.current));

  // En mobile, la solapa activa siempre queda a la vista (centrada) dentro del carrusel. Se mueve solo el carrusel, no
  // la página; al cargar, sin animación (un scroll suave al cargar se corta y la última solapa quedaba fuera de la vista).
  useEffect(() => {
    const c = contenedor.current;
    const el = c?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!c || !el) return;
    const r = el.getBoundingClientRect();
    const left = c.scrollLeft + r.left - c.getBoundingClientRect().left - (c.clientWidth - r.width) / 2;
    c.scrollTo({ left, behavior: primera.current ? "auto" : "smooth" });
    primera.current = false;
  }, [activa]);

  return (
    <>
      <div ref={marca} aria-hidden />
      <div
        ref={barra}
        data-oculta={oculta || undefined}
        className={cn(
          "a-sangre sticky top-14 z-30 mt-5 border-b border-border bg-bg transition-[translate,opacity] duration-(--duration-short) ease-(--ease-standard) motion-reduce:transition-none lg:top-15 lg:mt-6",
          // Escondidas: suben fuera de la pantalla (por detrás de la barra superior, z-40) y no se pueden tocar.
          oculta && "pointer-events-none -translate-y-[calc(100%+56px)] opacity-0 lg:-translate-y-[calc(100%+60px)]",
        )}
      >
        <LayoutGroup id={`tabs-${etiqueta}`}>
          <nav aria-label={etiqueta}>
            <div ref={contenedor} className="carril -mx-4 overflow-x-auto px-4 md:-mx-10 md:px-10 lg:mx-0 lg:px-0">
              <ul className="inline-flex h-11 min-w-max items-stretch gap-6 lg:h-12 lg:gap-8">
                {solapas.map((s) => {
                  const activo = s.href === activa;
                  return (
                    <li key={s.href} className="flex">
                      <Link
                        href={s.href}
                        scroll={false}
                        aria-current={activo ? "page" : undefined}
                        className={cn(
                          "relative flex items-center text-[15px] whitespace-nowrap transition-colors duration-(--duration-short)",
                          activo ? "font-semibold text-text" : "font-medium text-text-2 hover:text-text",
                        )}
                      >
                        {activo && (
                          <m.span
                            layoutId="thumb-solapa"
                            className="absolute inset-x-0 bottom-0 h-[3px] bg-inverse"
                            transition={{ type: "spring", stiffness: 420, damping: 36, mass: 1 }}
                          />
                        )}
                        {s.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        </LayoutGroup>
      </div>
    </>
  );
}
