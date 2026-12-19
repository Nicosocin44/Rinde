"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { Delta } from "@/components/ui/delta";
import { cn } from "@/lib/cn";
import { fechaCorta, nombreMes, porcentaje } from "@/lib/format";
import { useAncho } from "@/lib/use-ancho";
import { conMargen, escalaLineal, ticksLindos } from "./escalas";

export type BarraMes = {
  /** "AAAA-MM". */
  mes: string;
  desde: string;
  hasta: string;
  /** Fracción (0,032 = +3,2 %). null: ese mes no hubo plata invertida. */
  rendimiento: number | null;
};

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const NBSP = " ";

/** Rectángulo con las dos esquinas de la punta redondeadas (arriba si sube, abajo si baja). */
function barra(x: number, y0: number, y1: number, ancho: number): string {
  const alto = Math.abs(y1 - y0);
  const r = Math.min(4, ancho / 2, alto);
  if (y1 <= y0) {
    // Sube: la base en y0 y la punta arriba, en y1.
    return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + ancho - r}Q${x + ancho},${y1} ${x + ancho},${y1 + r}V${y0}Z`;
  }
  return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + ancho - r}Q${x + ancho},${y1} ${x + ancho},${y1 - r}V${y0}Z`;
}

/**
 * Rendimiento de cada mes en barras: para arriba y en verde si el mes ganó, para abajo y en rojo si perdió. Mismo
 * encabezado que PriceChart en modo compacto (título, una línea de dato y la fila de botones), así se pueden alternar
 * en el mismo lugar sin que la página salte. Las barras crecen desde el cero al aparecer (con reduced motion, un fundido).
 */
export function BarrasRendimiento({
  meses,
  titulo,
  alto = 240,
  acciones,
  hoy,
  className,
}: {
  meses: BarraMes[];
  titulo: ReactNode;
  alto?: number;
  /** Botones a la derecha del título (por ejemplo, el selector Línea / Barras). */
  acciones?: ReactNode;
  /** Para marcar el mes en curso. */
  hoy: string;
  className?: string;
}) {
  const [ref, ancho] = useAncho<HTMLDivElement>(640);
  const [sel, setSel] = useState<number | null>(null);

  const valores = meses.map((m) => m.rendimiento ?? 0);
  const dominio = conMargen([Math.min(0, ...valores), Math.max(0, ...valores)], 0.12);
  // El cero siempre adentro y, si todo subió (o todo bajó), sin margen del otro lado.
  if (Math.min(...valores) >= 0) dominio[0] = 0;
  if (Math.max(...valores) <= 0) dominio[1] = 0;
  const m = { t: 22, r: 48, b: 34, l: 2 };
  const y = escalaLineal(dominio, [alto - m.b, m.t]);
  const ticks = ticksLindos(dominio[0], dominio[1], 4).filter((t) => t >= dominio[0] - 1e-12 && t <= dominio[1] + 1e-12);
  // Un decimal solo si alguna línea no cae en un porcentaje entero (2,5 %), para no mostrar "3 %" en la de 2,5 %.
  const decimales = ticks.some((t) => Math.abs(t * 100 - Math.round(t * 100)) > 1e-9) ? 1 : 0;
  const n = Math.max(1, meses.length);
  const banda = (ancho - m.l - m.r) / n;
  const anchoBarra = Math.max(4, Math.min(40, banda * 0.7));
  const cada = banda >= 26 ? 1 : banda >= 13 ? 2 : 3;
  // Se nombra uno de cada `cada` meses, contando desde el último (el más reciente siempre tiene nombre).
  const conNombre = (i: number) => (meses.length - 1 - i) % cada === 0;
  const primeroConNombre = meses.findIndex((_, i) => conNombre(i));
  const y0 = y(0);
  const mesHoy = hoy.slice(0, 7);
  const conDato = meses.filter((x) => x.rendimiento !== null);
  const positivos = conDato.filter((x) => x.rendimiento! > 0).length;

  const elegir = (e: PointerEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - caja.left - m.l) / banda);
    setSel(i >= 0 && i < meses.length ? i : null);
  };

  const elegido = sel !== null ? meses[sel] : null;
  const nombre = (b: BarraMes) => `${nombreMes(`${b.mes}-01`)}${NBSP}${b.mes.slice(0, 4)}`;
  const aclaracion = (b: BarraMes) =>
    b.mes === mesHoy ? " (en curso)" : b === meses[0] && b.desde.slice(8) !== "01" && b.desde.slice(0, 7) === b.mes ? ` (desde el ${fechaCorta(b.desde)})` : "";

  return (
    <div className={cn("@container flex flex-col gap-5", className)}>
      <div className="flex flex-col gap-4 @min-[46rem]:flex-row @min-[46rem]:items-end @min-[46rem]:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="text-label">{titulo}</div>
          <p className="tabular h-5 text-chico text-text-2" aria-live="polite">
            {elegido ? (
              <span className="inline-flex items-center gap-1.5">
                {nombre(elegido)}
                {aclaracion(elegido)}:{" "}
                {elegido.rendimiento === null ? <span className="text-text-3">sin plata invertida</span> : <Delta valor={elegido.rendimiento} decimales={1} className="font-medium" />}
              </span>
            ) : (
              `${positivos} de ${conDato.length} ${conDato.length === 1 ? "mes" : "meses"} en positivo`
            )}
          </p>
        </div>
        {acciones && <div className="carril flex max-w-full items-center gap-2 overflow-x-auto *:shrink-0 @min-[46rem]:overflow-visible @min-[46rem]:mask-none">{acciones}</div>}
      </div>

      <div ref={ref} className="relative w-full touch-pan-y select-none" style={{ height: alto }}>
        <svg
          width={ancho}
          height={alto}
          role="img"
          aria-label={`Rendimiento de cada mes: ${meses.map((b) => `${nombre(b)} ${b.rendimiento === null ? "sin dato" : porcentaje(b.rendimiento, 1)}`).join(", ")}`}
          className="overflow-visible"
          onPointerDown={elegir}
          onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons ? elegir(e) : undefined)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setSel(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={ancho - m.r} y1={y(t)} y2={y(t)} stroke={Math.abs(t) < 1e-12 ? "var(--c-border-strong)" : "var(--c-border)"} />
              <text x={ancho - m.r + 10} y={y(t)} dy="0.32em" className="fill-text-3 text-[11px] tabular">
                {Math.abs(t) < 1e-12 ? "0 %" : porcentaje(t, decimales)}
              </text>
            </g>
          ))}

          {meses.map((b, i) => {
            const x = m.l + i * banda + (banda - anchoBarra) / 2;
            const v = b.rendimiento;
            const activo = sel === i;
            const apagado = sel !== null && !activo;
            const enCurso = b.mes === mesHoy;
            const [num, mesTxt] = [Number(b.mes.slice(5)), b.mes.slice(0, 4)];
            const mostrarEtiqueta = conNombre(i);
            // El año va debajo del primer mes con nombre y de cada enero.
            const conAnio = mostrarEtiqueta && (i === primeroConNombre || num === 1);
            return (
              <g key={b.mes}>
                {v !== null && Math.abs(y(v) - y0) >= 0.5 && (
                  <path
                    d={barra(x, y0, y(v), anchoBarra)}
                    className={cn("barra-crece transition-opacity duration-(--duration-micro)", v < 0 && "barra-crece-abajo")}
                    style={{ fill: v < 0 ? "var(--c-loss)" : "var(--c-gain)", opacity: apagado ? 0.3 : enCurso && !activo ? 0.6 : 1, animationDelay: `${i * 18}ms` }}
                  />
                )}
                {v !== null && Math.abs(y(v) - y0) < 0.5 && <line x1={x} x2={x + anchoBarra} y1={y0} y2={y0} stroke="var(--c-text-3)" strokeWidth={2} />}
                {activo && v !== null && (
                  <text
                    x={x + anchoBarra / 2}
                    y={v < 0 ? y(v) + 14 : y(v) - 6}
                    textAnchor="middle"
                    className="tabular text-[11px] font-semibold"
                    style={{ fill: v < 0 ? "var(--c-loss)" : "var(--c-gain)", paintOrder: "stroke", stroke: "var(--c-bg)", strokeWidth: 3 }}
                  >
                    {`${v > 0 ? "+" : ""}${porcentaje(v, 1)}`}
                  </text>
                )}
                {mostrarEtiqueta && (
                  <text x={x + anchoBarra / 2} y={alto - m.b + 16} textAnchor="middle" className={cn("text-[11px] tabular", activo ? "fill-text font-medium" : "fill-text-3")}>
                    {MESES_CORTOS[num - 1]}
                    {conAnio && (
                      <tspan x={x + anchoBarra / 2} dy="13" className="fill-text-3 text-[10px]">
                        {mesTxt}
                      </tspan>
                    )}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
