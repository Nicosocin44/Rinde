import { m } from "motion/react";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * Una solapa: texto, y en la activa una línea debajo que viaja de una a otra (`grupo` la comparte entre las de la misma
 * barra). La activa va en negrita: un duplicado invisible del texto (`after:`) ya reserva ese ancho, así al cambiar las
 * demás no se corren.
 */
export function Solapa({ href, label, activa, grupo, scroll, className }: { href: string; label: string; activa: boolean; grupo: string; scroll?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      scroll={scroll}
      aria-current={activa ? "page" : undefined}
      data-label={label}
      className={cn(
        "relative flex flex-col justify-center px-3 text-[15px] whitespace-nowrap focus-visible:-outline-offset-2 transition-colors duration-(--duration-short) after:invisible after:h-0 after:overflow-hidden after:font-bold after:content-[attr(data-label)] lg:px-4 lg:text-[16px]",
        activa ? "font-bold text-text" : "font-medium text-text-2 hover:text-text",
        className,
      )}
    >
      {label}
      {activa && <m.span aria-hidden layoutId={grupo} className="absolute inset-x-3 bottom-0 h-[3px] bg-text lg:inset-x-4" transition={{ type: "spring", stiffness: 420, damping: 36, mass: 1 }} />}
    </Link>
  );
}
