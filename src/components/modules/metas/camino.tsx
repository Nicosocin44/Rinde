"use client";

import { useState } from "react";
import { escalaLineal, ticksLindos } from "@/components/charts/escalas";
import type { PuntoCamino } from "@/lib/calculos";
import { useAncho } from "@/lib/use-ancho";
import { cn } from "@/lib/cn";

/** Cuántas barras entran como mucho: en el celular, menos y más anchas. Con más meses, una barra cada tantos meses. */
const BARRAS_MAXIMAS = { celular: 14, compu: 26 } as const;
/** Espacio entre lo que ponés y lo que rinde dentro de una barra. */
const SEPARACION = 2;
/** Ancho estimado de cada letra de los meses (11 px), para que las etiquetas del eje no se encimen. */
const ANCHO_LETRA = 6;

/**
 * Las barras que se dibujan: una por mes, o una cada `paso` meses si son muchos (siempre "Hoy" y el último mes).
 * Puro, para probarlo.
 */
export function barrasDelCamino(puntos: PuntoCamino[], maximo: number): PuntoCamino[] {
  if (puntos.length === 0) return [];
  const ultimo = puntos[puntos.length - 1]!;
  const paso = Math.max(1, Math.ceil(ultimo.mes / Math.max(1, maximo - 1)));
  return puntos.filter((p) => p.mes % paso === 0 || p.mes === ultimo.mes);
}

/**
 * Qué meses llevan etiqueta abajo sin encimarse: primero "Hoy", tu fecha y el último; después, los demás de izquierda a
 * derecha, mientras haya lugar. Devuelve los índices de las barras. Puro, para probarlo.
 */
export function etiquetasDelEje(centros: number[], textos: string[], prioridad: number[], separacion = 8): number[] {
  const cajas: [number, number][] = [];
  const elegidas: number[] = [];
  const orden = [...prioridad, ...centros.map((_, i) => i)];
  for (const i of orden) {
    if (i < 0 || i >= centros.length || elegidas.includes(i)) continue;
    const w = textos[i]!.length * ANCHO_LETRA;
    const caja: [number, number] = [centros[i]! - w / 2 - separacion / 2, centros[i]! + w / 2 + separacion / 2];
    if (cajas.some(([a, b]) => caja[0] < b && a < caja[1])) continue;
    cajas.push(caja);
    elegidas.push(i);
  }
  return elegidas.sort((a, b) => a - b);
}

/**
 * Dónde cae un mes con decimales (la fecha de la meta: 9,9 meses desde hoy) entre los centros de las barras. Interpola
 * entre las dos barras que lo rodean. null si queda fuera del gráfico. Puro, para probarlo.
 */
export function posicionDeMes(meses: number[], centros: number[], mes: number): number | null {
  for (let i = 0; i < meses.length; i++) {
    if (meses[i] === mes) return centros[i]!;
    if (i > 0 && meses[i - 1]! < mes && mes < meses[i]!) return centros[i - 1]! + ((mes - meses[i - 1]!) / (meses[i]! - meses[i - 1]!)) * (centros[i]! - centros[i - 1]!);
  }
  return null;
}

/** El margen derecho justo para que entren los números del eje (en dólares son más largos: "US$ 800"). */
export function margenDerecho(textos: string[], anchoLetra = 6.6): number {
  return Math.max(40, Math.ceil(Math.max(0, ...textos.map((t) => t.length)) * anchoLetra) + 14);
}

/** Una barra con las esquinas de arriba redondeadas (la base, recta sobre el eje). */
function barra(x: number, w: number, abajo: number, arriba: number, radio: number): string {
  const h = abajo - arriba;
  if (h <= 0.5) return "";
  const r = Math.min(radio, w / 2, h);
  return `M${x},${abajo}V${arriba + r}A${r},${r} 0 0 1 ${x + r},${arriba}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${arriba + r}V${abajo}Z`;
}

/**
 * Camino a la meta, mes a mes: cada barra es lo que tenés ese mes, partida en lo que pusiste (gris) y lo que rindió
 * (acento, solo si algo rinde). La línea punteada es lo que va a costar la meta (en pesos sube con la inflación) y lleva
 * su nombre a la derecha. Una línea vertical marca la fecha que elegiste; "Llegás", el primer mes que alcanza. Al pasar
 * el cursor o tocar una barra, los números de ese mes.
 */
export function CaminoMeta({
  puntos,
  mesMeta,
  formatoY,
  formatoMonto,
  etiquetaMes,
  alto = 248,
  className,
}: {
  puntos: PuntoCamino[];
  /** Meses (con decimales) desde hoy hasta la fecha de la meta: el 17/10 visto el 20/12 son 9,9. */
  mesMeta: number;
  /** Para el eje: "$ 3 M". */
  formatoY: (v: number) => string;
  /** Para el detalle de cada mes: "$ 3.250.000". */
  formatoMonto: (v: number) => string;
  etiquetaMes: (mes: number) => string;
  alto?: number;
  className?: string;
}) {
  const [ref, ancho] = useAncho<HTMLDivElement>(640);
  const [activa, setActiva] = useState<number | null>(null);
  if (puntos.length < 2) return null;

  const celular = ancho < 480;
  const barras = barrasDelCamino(puntos, celular ? BARRAS_MAXIMAS.celular : BARRAS_MAXIMAS.compu);
  const ultima = barras[barras.length - 1]!;
  const maxY = Math.max(...barras.map((p) => Math.max(p.total, p.objetivo, p.puesto)));
  const ticks = ticksLindos(0, maxY, 4).filter((t) => t > 0 && t <= maxY * 1.1);
  const textoMeta = formatoY(ultima.objetivo);
  const m = { t: 30, r: margenDerecho([...ticks.map(formatoY), textoMeta]), b: 28, l: 0 };
  const anchoUtil = Math.max(1, ancho - m.l - m.r);
  const lugar = anchoUtil / barras.length;
  const anchoBarra = Math.min(36, Math.max(4, lugar * 0.64));
  const centro = (i: number) => m.l + lugar * (i + 0.5);
  const y = escalaLineal([0, maxY * 1.1], [alto - m.b, m.t]);
  const yMeta = y(ultima.objetivo);
  // Los números del eje que chocarían con el nombre de la meta (dos renglones) no van.
  const ticksY = ticks.filter((t) => Math.abs(y(t) - yMeta) >= 26);
  const conRendimiento = barras.some((p) => p.ganancia > 0.5);

  // Tu fecha: donde cae entre las barras (el 17/10 va justo antes de la barra del 20/10). Llegás: la primera que alcanza.
  const xFecha = mesMeta > 0 ? posicionDeMes(barras.map((p) => p.mes), barras.map((_, i) => centro(i)), mesMeta) : null;
  const iCercana = xFecha === null ? -1 : Math.min(barras.length - 1, Math.max(0, Math.round((xFecha - m.l) / lugar - 0.5)));
  const iLlega = barras.findIndex((p) => p.mes > 0 && p.objetivo > 0 && p.total >= p.objetivo);

  const textos = barras.map((p) => (p.mes === 0 ? "Hoy" : etiquetaMes(p.mes)));
  const conEtiqueta = new Set(etiquetasDelEje(barras.map((_, i) => centro(i)), textos, [0, barras.length - 1, iCercana]));

  // La línea de lo que cuesta va de borde a borde, pasando por el centro de cada barra.
  const linea = [`M${m.l},${y(barras[0]!.objetivo)}`, ...barras.map((p, i) => `L${centro(i)},${y(p.objetivo)}`), `L${m.l + anchoUtil},${yMeta}`].join("");
  // Para que las líneas no tapen el texto: un borde del color del fondo alrededor de las letras.
  const halo = { paintOrder: "stroke", stroke: "var(--c-bg)", strokeWidth: 4, strokeLinejoin: "round" } as const;

  const elegir = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - rect.left - m.l) / lugar);
    setActiva(i >= 0 && i < barras.length ? i : null);
  };
  const mostrada = activa !== null ? barras[activa] : undefined;
  const xActiva = activa !== null ? centro(activa) : 0;

  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <div ref={ref} className="relative w-full touch-pan-y" style={{ height: alto }}>
        <svg
          width={ancho}
          height={alto}
          role="img"
          aria-label={`Camino a la meta, mes a mes: lo que ponés${conRendimiento ? ", lo que rinde" : ""} y lo que va a costar`}
          onPointerMove={elegir}
          onPointerDown={elegir}
          onPointerLeave={() => setActiva(null)}
          className="block"
        >
          {ticksY.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={ancho - m.r} y1={y(t)} y2={y(t)} stroke="var(--c-border)" />
              <text x={ancho - m.r + 10} y={y(t)} dy="0.32em" className="fill-text-3 text-[11px] tabular">
                {formatoY(t)}
              </text>
            </g>
          ))}

          {xFecha !== null && (
            <g>
              <line x1={xFecha} x2={xFecha} y1={m.t - 8} y2={alto - m.b} stroke="var(--c-text-2)" strokeDasharray="2 3" />
              <text x={Math.min(Math.max(xFecha, m.l + 26), m.l + anchoUtil - 26)} y={m.t - 14} textAnchor="middle" className="fill-text-2 text-[11px] font-medium">
                Tu fecha
              </text>
            </g>
          )}

          {barras.map((p, i) => {
            const x = centro(i) - anchoBarra / 2;
            const tope = y(p.total);
            const puesto = y(Math.min(p.puesto, p.total));
            const rinde = p.total > p.puesto && puesto - tope > SEPARACION + 1;
            const atenuada = activa !== null && activa !== i;
            return (
              <g key={p.mes} opacity={atenuada ? 0.45 : 1} className="transition-opacity duration-(--duration-micro)">
                <path d={barra(x, anchoBarra, y(0), rinde ? puesto : tope, 4)} fill="var(--c-text-3)" fillOpacity={0.5} />
                {rinde && <path d={barra(x, anchoBarra, puesto - SEPARACION, tope, 4)} fill="var(--c-accent)" />}
              </g>
            );
          })}

          <path d={linea} fill="none" stroke="var(--c-text)" strokeWidth={1.75} strokeDasharray="5 4" strokeLinejoin="round" />
          {/* El nombre de la meta, a la derecha de su línea: no hace falta ir a la leyenda. */}
          <text x={ancho - m.r + 10} y={yMeta - 4} className="fill-text-2 text-[11px] font-medium">
            Meta
          </text>
          <text x={ancho - m.r + 10} y={yMeta + 10} className="fill-text text-[11px] font-semibold tabular">
            {textoMeta}
          </text>

          {iLlega >= 0 && (
            <text x={centro(iLlega)} y={y(barras[iLlega]!.total) - 8} textAnchor="middle" className="fill-text text-[12px] font-semibold" {...halo}>
              Llegás
            </text>
          )}

          <line x1={m.l} x2={ancho - m.r} y1={y(0)} y2={y(0)} stroke="var(--c-border-strong)" />
          {barras.map((p, i) =>
            conEtiqueta.has(i) ? (
              <text key={p.mes} x={centro(i)} y={alto - 8} textAnchor="middle" className={cn("text-[11px] tabular", activa === i ? "fill-text font-semibold" : "fill-text-3")}>
                {textos[i]}
              </text>
            ) : null,
          )}
        </svg>

        {mostrada && (
          <div
            className="pointer-events-none absolute top-1 z-10 w-max rounded-(--radius-control) bg-surface px-3 py-2 text-chico shadow-(--shadow-overlay)"
            style={xActiva < ancho / 2 ? { left: xActiva + anchoBarra / 2 + 10 } : { right: ancho - xActiva + anchoBarra / 2 + 10 }}
            aria-live="polite"
          >
            <p className="font-semibold text-text">{mostrada.mes === 0 ? "Hoy" : etiquetaMes(mostrada.mes)}</p>
            <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 tabular">
              <dt className="text-text-2">Pusiste</dt>
              <dd className="text-right text-text">{formatoMonto(mostrada.puesto)}</dd>
              {conRendimiento && (
                <>
                  <dt className="text-text-2">Rindió</dt>
                  <dd className="text-right text-text">{formatoMonto(mostrada.ganancia)}</dd>
                </>
              )}
              <dt className="font-medium text-text">Tenés</dt>
              <dd className="text-right font-medium text-text">{formatoMonto(mostrada.total)}</dd>
              <dt className="text-text-2">Cuesta</dt>
              <dd className="text-right text-text">{formatoMonto(mostrada.objetivo)}</dd>
            </dl>
          </div>
        )}
      </div>

      {/* "Lo que rinde" solo si algo rinde: con la plata quieta (o en dólares guardados) no hay nada azul. */}
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-chico text-text-2">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-[3px] bg-text-3/50" /> Lo que ponés
        </span>
        {conRendimiento && (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-[3px] bg-accent" /> Lo que rinde
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="w-5 border-t-2 border-dashed border-text" /> Lo que cuesta la meta
        </span>
      </figcaption>

      {/* Las tablas no se achican a 1 px: el sr-only va en un envoltorio, así no ensancha la página en el celular. */}
      <div className="sr-only">
        <table>
          <caption>Camino a la meta, mes a mes</caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Lo que pusiste</th>
              {conRendimiento && <th scope="col">Lo que rindió</th>}
              <th scope="col">Lo que tenés</th>
              <th scope="col">Lo que cuesta la meta</th>
            </tr>
          </thead>
          <tbody>
            {barras.map((p, i) => (
              <tr key={p.mes}>
                <th scope="row">{textos[i]}</th>
                <td>{formatoMonto(p.puesto)}</td>
                {conRendimiento && <td>{formatoMonto(p.ganancia)}</td>}
                <td>{formatoMonto(p.total)}</td>
                <td>{formatoMonto(p.objetivo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
