import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** El encabezado de cada bloque del Inicio: título, una línea si hace falta y adónde seguir. */
export function Seccion({ id, titulo, bajada, href, verTodo, className, children }: { id: string; titulo: string; bajada?: string; href?: string; verTodo?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`titulo-${id}`} className={cn("scroll-mt-20", className)}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:mb-5">
        <div className="min-w-0">
          <h2 id={`titulo-${id}`} className="text-h2 text-balance">
            {titulo}
          </h2>
          {bajada && <p className="mt-1.5 max-w-[68ch] text-bajada">{bajada}</p>}
        </div>
        {href && (
          <Link href={href} className="group -my-2 inline-flex items-center gap-1.5 py-2 text-[15px] font-semibold text-accent">
            {verTodo}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-(--duration-short) group-hover:translate-x-[3px]" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
