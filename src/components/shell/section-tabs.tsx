"use client";

import { LayoutGroup } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
 * de una a otra). Pegajosas debajo de la nav.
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
  // Pegadas, llevan detrás una franja de fondo (de la barra de arriba para abajo, a todo el ancho): el contenido que pasa
  // por debajo desaparece prolijo en vez de verse encimado con el texto de las solapas.
  const [pegadas, setPegadas] = useState(false);
  useEffect(() => {
    const revisar = () => setPegadas(estanPegadas(barra.current, marca.current));
    window.addEventListener("scroll", revisar, { passive: true });
    window.addEventListener("resize", revisar);
    return () => {
      window.removeEventListener("scroll", revisar);
      window.removeEventListener("resize", revisar);
    };
  }, []);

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
        data-pegadas={pegadas || undefined}
        className={cn(
          "sticky top-[76px] z-30 -mx-4 mt-6 px-4 transition-[translate,opacity] duration-(--duration-short) ease-(--ease-standard) motion-reduce:transition-none md:-mx-10 md:px-10 lg:top-[92px] lg:mx-0 lg:mt-8 lg:px-0",
          // La línea de abajo, de lado a lado de la pantalla. La de la solapa activa va encima.
          "after:pointer-events-none after:absolute after:bottom-0 after:left-1/2 after:-z-10 after:h-px after:w-screen after:-translate-x-1/2 after:bg-border",
          // La franja: desde arriba de todo (cubre también el espacio entre las dos barras) hasta debajo de las solapas.
          pegadas &&
            "before:pointer-events-none before:absolute before:bottom-0 before:left-1/2 before:-z-10 before:h-[calc(100%+76px)] before:w-screen before:-translate-x-1/2 before:bg-bg/85 before:backdrop-blur-md lg:before:h-[calc(100%+92px)]",
          // Escondidas: suben fuera de la pantalla (por detrás de la barra superior, z-40) y no se pueden tocar.
          oculta && "pointer-events-none -translate-y-[calc(100%+76px)] opacity-0 lg:-translate-y-[calc(100%+92px)]",
        )}
      >
        <LayoutGroup id={`tabs-${etiqueta}`}>
          <nav aria-label={etiqueta}>
            <div ref={contenedor} className="carril -mx-4 overflow-x-auto px-1 md:-mx-10 md:px-7 lg:-mx-4 lg:px-0">
              <ul className="flex h-12 w-max items-stretch lg:h-14">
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
