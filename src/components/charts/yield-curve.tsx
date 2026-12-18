"use client";

import { curveMonotoneX, line } from "d3-shape";
import { m as Mo, useInView } from "motion/react";
import { useId, useRef } from "react";
import { mesAnio, porcentaje } from "@/lib/format";
import { useAncho } from "@/lib/use-ancho";
import { cn } from "@/lib/cn";
import { ubicarEtiquetas, type Caja } from "./etiquetas";
import { conMargen, escalaLineal, ticksLindos } from "./escalas";

export type PuntoCurva = {
  id: string;
  x: number;
  y: number;
  etiqueta: string;
  fechaX?: string;
  color?: string;
  /** Fuera de la curva (atípico): se dibuja hueco y no entra en el ajuste. */
  hueco?: boolean;
};
type XY = { x: number; y: number };
type Serie = { puntos: XY[]; color: string; nombre?: string };

const ANCHO_LETRA = 6.4;

/**
 * Curva de rendimiento: puntos con el ticker al lado (sin encimarse), la curva ajustada suave y, si se pasan, los
 * tramos de plazo (corto, mediano y largo) de fondo y la curva de hace una semana punteada.
 * Hover sincronizable con una tabla (`seleccionado` / `onSeleccionar`): el punto seleccionado crece, se pinta de accent
 * y muestra un chip con su tasa. Interacción firma 5: la curva se dibuja en 600 ms la primera vez que entra en pantalla.
 */
export function YieldCurve({
  puntos,
  ajuste,
  seleccionado,
  onSeleccionar,
  alto = 280,
  mini = false,
  formatoY = (v) => porcentaje(v, 0),
  formatoX,
  etiquetaEjeX = "días",
  className,
  ajustesExtra = [],
  colorAjuste,
  nombreAjuste,
  plazos = [],
  referencia = [],
  etiquetas = !mini,
}: {
  puntos: PuntoCurva[];
  ajuste: XY[];
  /** Curvas adicionales (por ejemplo, bonos ley NY y ley local), cada una con su color y su nombre al final. */
  ajustesExtra?: Serie[];
  /** Color de la curva principal (por defecto, accent; en la versión mini, gris). */
  colorAjuste?: string;
  nombreAjuste?: string;
  /** Tramos de plazo, en la unidad del eje X. El del medio va sombreado; cada uno con su nombre arriba. */
  plazos?: { desde: number; hasta: number; nombre: string }[];
  /** Curvas de otra fecha (hace una semana), punteadas. */
  referencia?: Serie[];
  /** El ticker al lado de cada punto. */
  etiquetas?: boolean;
  seleccionado?: string | null;
  onSeleccionar?: (id: string | null) => void;
  alto?: number;
  mini?: boolean;
  formatoY?: (v: number) => string;
  formatoX?: (v: number) => string;
  etiquetaEjeX?: string;
  className?: string;
}) {
  const [ref, ancho] = useAncho<HTMLDivElement>(mini ? 360 : 720);
  const svgRef = useRef<SVGSVGElement>(null);
  const idRelleno = useId();
  const enVista = useInView(svgRef, { once: true, margin: "0px 0px -10% 0px" });

  if (puntos.length === 0) return <div className={cn("h-full", className)} style={{ height: alto }} />;

  const color = colorAjuste ?? (mini ? "var(--c-text-3)" : "var(--c-accent)");
  const m = mini ? { t: 22, r: 12, b: 12, l: 12 } : { t: plazos.length ? 36 : 28, r: 48, b: 28, l: 8 };
  const xs = puntos.map((p) => p.x);
  const ys = [...puntos.map((p) => p.y), ...ajuste.map((p) => p.y), ...[...ajustesExtra, ...referencia].flatMap((a) => a.puntos.map((p) => p.y))];
  const dx = conMargen([Math.min(...xs), Math.max(...xs)], 0.06);
  const dy = conMargen([Math.min(...ys), Math.max(...ys)], mini ? 0.25 : 0.18);
  const x = escalaLineal(dx, [m.l, ancho - m.r]);
  const y = escalaLineal(dy, [alto - m.b, m.t]);
  const ticksY = ticksLindos(dy[0], dy[1], mini ? 2 : 4).filter((t) => t >= dy[0] && t <= dy[1]);
  const ticksX = ticksLindos(dx[0], dx[1], ancho < 480 ? 3 : 6).filter((t) => t >= dx[0] && t <= dx[1] && t >= 0);
  const trazar = (ps: XY[]) =>
    line<XY>()
      .x((p) => x(p.x))
      .y((p) => y(p.y))
      .curve(curveMonotoneX)(ps);
  const trazo = trazar(ajuste);
  const relleno = trazo && !mini ? `${trazo}L${x(ajuste.at(-1)!.x)},${alto - m.b}L${x(ajuste[0]!.x)},${alto - m.b}Z` : null;
  const sel = puntos.find((p) => p.id === seleccionado) ?? null;
  const etiquetasFijas = mini ? [puntos[0], puntos[puntos.length - 1]].filter(Boolean) : [];

  // Tramos de plazo recortados al área visible.
  const bandas = plazos
    .map((p, i) => ({ ...p, i, x0: x(Math.max(p.desde, dx[0])), x1: x(Math.min(p.hasta, dx[1])) }))
    .filter((b) => b.x1 - b.x0 > 24);

  // Nombre de cada curva al final de su trazo, arriba a la izquierda del último punto.
  const series: Serie[] = [...(nombreAjuste && ajuste.length ? [{ puntos: ajuste, color, nombre: nombreAjuste }] : []), ...ajustesExtra];
  const nombres = series.flatMap((s) => {
    const fin = s.puntos.at(-1);
    // En pantallas angostas no entran sin pisar puntos: la leyenda de arriba ya los nombra.
    if (!s.nombre || !fin || mini || ancho < 480) return [];
    const w = s.nombre.length * ANCHO_LETRA;
    return [{ texto: s.nombre, color: s.color, x: x(fin.x), y: y(fin.y) - 9, caja: { x: x(fin.x) - w, y: y(fin.y) - 20, w, h: 12 } }];
  });

  // Tickers al lado de los puntos, sin encimarse con los nombres de las curvas, los tramos ni el eje Y.
  const reservadas: Caja[] = [...nombres.map((n) => n.caja), ...bandas.map((b) => ({ x: b.x0, y: 0, w: b.nombre.length * ANCHO_LETRA + 8, h: m.t - 8 }))];
  const ubicaciones = etiquetas
    ? ubicarEtiquetas(
        puntos.map((p) => ({ id: p.id, px: x(p.x), py: y(p.y), texto: p.etiqueta })),
        { ancho: ancho - m.r + 6, alto: alto - m.b + 4, anchoLetra: ANCHO_LETRA, ocupadas: reservadas },
      )
    : new Map();

  return (
    <div ref={ref} className={cn("relative w-full select-none", className)} style={{ height: alto }}>
      <svg
        ref={svgRef}
        width={ancho}
        height={alto}
        role="img"
        aria-label={`Curva de rendimiento: ${puntos.map((p) => `${p.etiqueta} ${formatoY(p.y)}`).join(", ")}`}
        onPointerLeave={() => onSeleccionar?.(null)}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={idRelleno} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.16} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>

        {bandas.map((b) => (
          <g key={b.nombre}>
            {b.i === 1 && <rect x={b.x0} y={m.t - 6} width={b.x1 - b.x0} height={alto - m.b - m.t + 6} fill="var(--c-text)" fillOpacity={0.03} />}
            <text x={b.x0 + 6} y={m.t - 14} className="fill-text-3 text-[11px] font-medium">
              {b.nombre}
            </text>
          </g>
        ))}

        {!mini &&
          ticksY.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={ancho - m.r} y1={y(t)} y2={y(t)} stroke="var(--c-border)" />
              <text x={ancho - m.r + 10} y={y(t)} dy="0.32em" className="fill-text-3 text-[11px] tabular">
                {formatoY(t)}
              </text>
            </g>
          ))}
        {!mini &&
          ticksX.map((t) => (
            <text key={t} x={x(t)} y={alto - 6} textAnchor="middle" className="fill-text-3 text-[11px] tabular">
              {formatoX ? formatoX(t) : `${Math.round(t)} ${etiquetaEjeX}`}
            </text>
          ))}

        {relleno && (
          <Mo.path d={relleno} fill={`url(#${idRelleno})`} initial={{ opacity: 0 }} animate={{ opacity: enVista ? 1 : 0 }} transition={{ delay: 0.45, duration: 0.4 }} />
        )}

        {referencia.map((r, k) => {
          const d = trazar(r.puntos);
          return d ? (
            <Mo.path
              key={k}
              d={d}
              fill="none"
              stroke={r.color}
              strokeOpacity={0.5}
              strokeWidth={1.5}
              strokeDasharray="3 4"
              initial={{ opacity: 0 }}
              animate={{ opacity: enVista ? 1 : 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
            />
          ) : null;
        })}

        {trazo && (
          <Mo.path
            d={trazo}
            fill="none"
            stroke={color}
            strokeWidth={mini ? 1.5 : 2}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={enVista ? { pathLength: 1 } : { pathLength: 0 }}
            transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
          />
        )}

        {ajustesExtra.map((a, k) => {
          const d = trazar(a.puntos);
          return d ? (
            <Mo.path
              key={k}
              d={d}
              fill="none"
              stroke={a.color}
              strokeOpacity={0.85}
              strokeWidth={2}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={enVista ? { pathLength: 1 } : { pathLength: 0 }}
              transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
            />
          ) : null;
        })}

        {nombres.map((n) => (
          <text key={n.texto} x={n.x} y={n.y} textAnchor="end" className="text-[11px] font-semibold" style={{ fill: n.color }}>
            {n.texto}
          </text>
        ))}

        {puntos.map((p, i) => {
          const activo = p.id === seleccionado;
          const relleno = activo ? "var(--c-accent)" : (p.color ?? "var(--c-text)");
          return (
            <g key={p.id} onPointerEnter={() => onSeleccionar?.(p.id)} onClick={() => onSeleccionar?.(p.id)} className={onSeleccionar ? "cursor-pointer" : undefined}>
              {/* Zona táctil amplia, invisible. */}
              {onSeleccionar && <circle cx={x(p.x)} cy={y(p.y)} r={16} fill="transparent" />}
              <Mo.circle
                cx={x(p.x)}
                cy={y(p.y)}
                initial={{ opacity: 0 }}
                animate={{ opacity: enVista ? 1 : 0, r: activo ? 6.5 : mini ? 3.5 : 4.5 }}
                transition={{ opacity: { delay: 0.35 + i * 0.03, duration: 0.2 }, r: { type: "spring", stiffness: 420, damping: 30 } }}
                fill={p.hueco && !activo ? "var(--c-surface)" : relleno}
                stroke={p.hueco && !activo ? relleno : "var(--c-surface)"}
                strokeWidth={p.hueco && !activo ? 1.5 : activo ? 2 : 1.5}
              />
            </g>
          );
        })}

        {puntos.map((p, i) => {
          const u = ubicaciones.get(p.id);
          if (!u || p.id === seleccionado) return null;
          return (
            <Mo.text
              key={p.id}
              x={u.x}
              y={u.y}
              textAnchor={u.ancla}
              className={cn("pointer-events-none font-mono text-[10.5px]", p.hueco ? "fill-text-3" : "fill-text-2")}
              // Borde del color del fondo: se lee aunque la curva pase por debajo.
              style={{ paintOrder: "stroke", stroke: "var(--c-surface)", strokeWidth: 3, strokeLinejoin: "round" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: enVista ? 1 : 0 }}
              transition={{ delay: 0.45 + i * 0.03, duration: 0.2 }}
            >
              {p.etiqueta}
            </Mo.text>
          );
        })}

        {etiquetasFijas.map((p) =>
          p ? (
            <text key={p.id} x={x(p.x)} y={y(p.y) - 10} textAnchor={p === puntos[0] ? "start" : "end"} className="fill-text-3 text-[11px] font-medium">
              {p.etiqueta}
            </text>
          ) : null,
        )}
      </svg>

      {/* Chip chico pegado al punto (no una caja flotante gigante). */}
      {sel && !mini && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-(--radius-chip) bg-inverse px-2 py-1 text-[12px] font-medium whitespace-nowrap text-on-inverse"
          style={{ left: Math.min(Math.max(x(sel.x), 48), ancho - 48), top: y(sel.y) - 12 }}
        >
          {sel.etiqueta} · <span className="tabular">{formatoY(sel.y)}</span>
          {sel.fechaX && <span className="opacity-60"> · {mesAnio(sel.fechaX)}</span>}
        </div>
      )}
    </div>
  );
}
