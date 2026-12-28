"use client";

import { LayoutGroup } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useEsconderAlBajar } from "@/lib/use-esconder-al-bajar";
import { Solapa } from "./solapa";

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
 * Solapas de sección: texto sobre una línea a todo el ancho de la pantalla, con la activa subrayada (la línea se desliza
 * de una a otra). Pegajosas debajo de la nav. No son botones ni filtros (esos son el control segmentado): dicen en qué
 * parte de la sección estás.
 * Son rutas reales (/pesos/lecaps): se pueden compartir, indexar y volver atrás.
 *
 * Mientras se baja leyendo, ya pegadas arriba, se esconden junto con la barra superior; vuelven apenas se scrollea
 * para arriba (useEsconderAlBajar).
 */
export function SectionTabs({ solapas, etiqueta, sinSolapa = [] }: { solapas: { href: string; label: string }[]; etiqueta: string; /** Páginas de la sección que no son de ninguna solapa (con las que cuelgan de ellas): ahí no se marca ninguna. */ sinSolapa?: string[] }) {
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
            <div ref={contenedor} className="carril -mx-4 overflow-x-auto px-1 md:-mx-10 md:px-7 lg:-mx-4 lg:px-0">
              <ul className="flex h-11 w-max items-stretch lg:h-12">
                {solapas.map((s) => (
                  <li key={s.href} className="flex">
                    <Solapa href={s.href} label={s.label} activa={s.href === activa} grupo="linea-solapa" scroll={false} />
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </LayoutGroup>
      </div>
    </>
  );
}
