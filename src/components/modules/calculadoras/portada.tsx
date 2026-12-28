import { area, curveMonotoneX } from "d3-shape";
import Link from "next/link";
import type { ReactNode } from "react";
import { CifraGrande } from "@/components/ui/cifra-grande";
import { FlechaCirculo } from "@/components/ui/flecha-circulo";
import { Revelar } from "@/components/ui/revelar";
import type { PuntoAnual } from "@/lib/calculadoras/cuentas";
import type { Escenario } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { pesos } from "@/lib/format";

/** Un grupo de la portada: tres calculadoras. */
export function Grupo({ titulo, id, children }: { titulo: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-h3">
        {titulo}
      </h2>
      <ul className="mt-4 grid gap-3 lg:mt-5 lg:grid-cols-12 lg:gap-4">{children}</ul>
    </section>
  );
}

/**
 * Una calculadora en la portada: qué responde y, abajo, la respuesta de hoy para un ejemplo. Es la misma cuenta con la
 * que abre la calculadora. Si falta el dato del día, queda solo el ejemplo: nunca un número inventado.
 */
export function Pieza({
  href,
  titulo,
  pregunta,
  ejemplo,
  cifra,
  moneda = "ARS",
  pizarra = false,
  grande = false,
  indice = 0,
  className,
  children,
}: {
  href: string;
  titulo: string;
  pregunta: string;
  ejemplo: string;
  /** El monto de la respuesta, o la cifra ya armada (una tasa). null: sin dato. */
  cifra: number | ReactNode | null;
  moneda?: "ARS" | "USD";
  /** La que abre la página, en verde pizarra. Las demás son blancas con borde. */
  pizarra?: boolean;
  grande?: boolean;
  indice?: number;
  className?: string;
  /** El dibujo de la pieza grande. */
  children?: ReactNode;
}) {
  return (
    <Revelar como="li" indice={indice} className={cn("flex", className)}>
      <Link
        href={href}
        className={cn(
          "group presionable relative flex w-full flex-col overflow-hidden rounded-(--radius-panel) p-5 sm:p-6",
          pizarra ? "pizarra bg-bg" : "border border-border bg-surface transition-colors hover:border-border-strong",
          grande ? "lg:min-h-[480px] lg:p-8" : "lg:min-h-[232px]",
        )}
      >
        <span className="flex items-start justify-between gap-4">
          <span className="min-w-0">
            <span className={cn("block", grande ? "text-h2" : "text-h3")}>{titulo}</span>
            {/* En el celular, las chicas van sin la pregunta: el ejemplo ya la contesta, y entran más por pantalla. */}
            <span className={cn("mt-1 text-[15px] leading-[21px] text-pretty", grande ? "block" : "hidden sm:block")}>{pregunta}</span>
          </span>
          <FlechaCirculo />
        </span>
        <span className={cn("block", grande && children ? "mt-6 lg:mt-10" : "mt-2 sm:mt-6 lg:mt-auto lg:pt-6")}>
          <span className="block text-chico font-medium text-text-2">{ejemplo}</span>
          {cifra !== null && (
            <span className="mt-1.5 block">
              {typeof cifra === "number" ? <CifraGrande valor={cifra} moneda={moneda} maximo={grande ? 76 : 40} /> : cifra}
            </span>
          )}
        </span>
        {children}
      </Link>
    </Revelar>
  );
}

/** Lo puesto y lo ganado, año por año: sale por los bordes de la tarjeta. Solo dibujo (la cifra ya está escrita). */
export function MiniArea({ serie }: { serie: PuntoAnual[] }) {
  const ANCHO = 100;
  const ALTO = 40;
  const maxX = serie.at(-1)!.x;
  const maxY = Math.max(...serie.map((p) => p.base + p.extra));
  const x = (p: PuntoAnual) => (p.x / maxX) * ANCHO;
  const y = (v: number) => ALTO - (v / maxY) * ALTO;
  const base = area<PuntoAnual>().x(x).y0(ALTO).y1((p) => y(p.base)).curve(curveMonotoneX)(serie);
  const extra = area<PuntoAnual>().x(x).y0((p) => y(p.base)).y1((p) => y(p.base + p.extra)).curve(curveMonotoneX)(serie);
  return (
    <span className="mt-auto block pt-8">
      <span className="flex gap-5 text-chico font-medium">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-gain" /> Lo que ganás
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-text/25" /> Lo que ponés
        </span>
      </span>
      <svg aria-hidden viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none" className="-mx-5 -mb-5 mt-3 block h-28 w-[calc(100%+40px)] max-w-none sm:-mx-6 sm:-mb-6 sm:w-[calc(100%+48px)] lg:-mx-8 lg:-mb-8 lg:h-40 lg:w-[calc(100%+64px)]">
        <path d={base ?? ""} className="fill-text/25" />
        <path d={extra ?? ""} className="fill-gain" />
      </svg>
    </span>
  );
}

/** Las cuatro primeras alternativas, de mayor a menor. */
export function MiniRanking({ escenarios }: { escenarios: Escenario[] }) {
  const primeras = escenarios.slice(0, 4);
  const maximo = primeras[0]?.valor ?? 1;
  return (
    <span className="mt-auto flex flex-col gap-3 pt-8">
      {primeras.map((e, i) => (
        <span key={e.id} className="block">
          <span className="flex items-baseline justify-between gap-4 text-chico font-medium">
            <span>{e.nombre}</span>
            <span className="tabular">{pesos(e.valor, 0)}</span>
          </span>
          <span aria-hidden className="mt-1 block h-2.5 rounded-full bg-text/10">
            <span className={cn("block h-full rounded-full", i === 0 ? "bg-gain" : "bg-text-3/50")} style={{ width: `${(e.valor / maximo) * 100}%` }} />
          </span>
        </span>
      ))}
    </span>
  );
}
