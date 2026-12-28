"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { escalaLineal } from "@/components/charts/escalas";
import type { PuntoCamino } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { useAncho } from "@/lib/use-ancho";

/** Cuántas barras entran como mucho: en el celular, menos y más anchas. Con más meses, una barra cada tantos meses. */
const BARRAS_MAXIMAS = { celular: 14, compu: 26 } as const;
/** Espacio entre lo que ponés y lo que rinde dentro de una barra. */
const SEPARACION = 2;
/** Ancho estimado de cada letra de los meses (11 px), para que las etiquetas del eje no se encimen. */
const ANCHO_LETRA = 6;

/**
 * Las barras que se dibujan: una por mes, o una cada `paso` meses si son muchos. Siempre están "Hoy", el último mes y el
 * mes `clave` (el que muestra el detalle), así la cifra es la de ese mes y no la de uno cercano. Puro, para probarlo.
 */
export function barrasDelCamino(puntos: PuntoCamino[], maximo: number, clave = 0): PuntoCamino[] {
  if (puntos.length === 0) return [];
  const ultimo = puntos[puntos.length - 1]!;
  const paso = Math.max(1, Math.ceil(ultimo.mes / Math.max(1, maximo - 1)));
  const fijos = [0, ultimo.mes, ...(clave > 0 && clave < ultimo.mes ? [clave] : [])];
  // Las del medio van cada `paso` meses a partir de la clave, sin pegarse a "Hoy" ni al último.
  return puntos.filter((p) => fijos.includes(p.mes) || (Math.abs(p.mes - clave) % paso === 0 && Math.min(p.mes, ultimo.mes - p.mes) > paso / 2));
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

/**
 * Dónde van los dos carteles ("Tu fecha" y "Llegás") sin salirse ni encimarse: cada uno centrado en su mes y, si chocan,
 * se corren lo justo para los costados. Devuelve el borde izquierdo de cada uno. Puro, para probarlo.
 */
export function ubicarCarteles(carteles: { x: number; ancho: number }[], anchoTotal: number, separacion = 6): number[] {
  const orden = carteles.map((c, i) => ({ ...c, i })).sort((a, b) => a.x - b.x);
  const izq = orden.map((c) => Math.min(Math.max(0, c.x - c.ancho / 2), Math.max(0, anchoTotal - c.ancho)));
  for (let k = 1; k < orden.length; k++) {
    const choque = izq[k - 1]! + orden[k - 1]!.ancho + separacion - izq[k]!;
    if (choque <= 0) continue;
    const lugarDerecha = anchoTotal - orden[k]!.ancho - izq[k]!;
    const corre = Math.min(choque, Math.max(0, lugarDerecha));
    izq[k] = izq[k]! + corre;
    izq[k - 1] = Math.max(0, izq[k - 1]! - (choque - corre));
  }
  const salida: number[] = [];
  orden.forEach((c, k) => (salida[c.i] = izq[k]!));
  return salida;
}

/** Una barra con las esquinas de arriba redondeadas (la base, recta sobre el eje). */
function barra(x: number, w: number, abajo: number, arriba: number, radio: number): string {
  const h = abajo - arriba;
  if (h <= 0.5) return "";
  const r = Math.min(radio, w / 2, h);
  return `M${x},${abajo}V${arriba + r}A${r},${r} 0 0 1 ${x + r},${arriba}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${arriba + r}V${abajo}Z`;
}

/** Medidas del cartel, en px. */
const CARTEL = { alto: 24, letra: 6.7, aire: 20 } as const;
/** Lugar para los carteles y el nombre de la línea, arriba; y para los meses, abajo. */
const MARGEN = { t: 60, b: 26 } as const;

/**
 * Camino a la meta, mes a mes. Las barras crecen: lo que ponés (gris) y lo que rinde (acento). La línea es lo que cuesta
 * la meta. Dos carteles marcan "Tu fecha" y "Llegás"; si caen en el mismo mes, es uno solo. El detalle del mes elegido
 * (tocando, con el mouse o con las flechas) va arriba, en un lugar fijo: nada flota sobre las barras.
 */
export function CaminoMeta({
  puntos,
  mesFecha,
  mesLlegada,
  llegaFuera,
  textoLlegada,
  formatoCorto,
  formatoMonto,
  etiquetaMes,
  alto = 264,
  className,
}: {
  puntos: PuntoCamino[];
  /** Meses (con decimales) desde hoy hasta la fecha de la meta: el 17/10 visto el 20/12 son 9,9. */
  mesFecha: number;
  /** En cuántos meses llega. null = no llega. */
  mesLlegada: number | null;
  /** Llega, pero tan lejos que no entra: el cartel queda contra el borde derecho y dice cuándo. */
  llegaFuera: boolean;
  /** "nov 2041", para el cartel del borde. */
  textoLlegada: string | null;
  /** Para el nombre de la línea: "$ 3,2 M". */
  formatoCorto: (v: number) => string;
  /** Para el detalle: "$ 3.250.000". */
  formatoMonto: (v: number) => string;
  etiquetaMes: (mes: number) => string;
  alto?: number;
  className?: string;
}) {
  const [ref, ancho] = useAncho<HTMLDivElement>(640);
  const [activa, setActiva] = useState<number | null>(null);
  if (puntos.length < 2) return null;

  // Sin tocar nada, el detalle muestra el mes en que llegás (o, si no llegás, el de tu fecha).
  const mesInicial = Math.round(mesLlegada !== null && !llegaFuera ? mesLlegada : mesFecha);
  const barras = barrasDelCamino(puntos, ancho < 480 ? BARRAS_MAXIMAS.celular : BARRAS_MAXIMAS.compu, mesInicial);
  const meses = barras.map((p) => p.mes);
  const maxY = Math.max(...barras.map((p) => Math.max(p.total, p.objetivo)));
  const lugar = ancho / barras.length;
  const anchoBarra = Math.min(40, Math.max(4, lugar * 0.7));
  const centros = barras.map((_, i) => lugar * (i + 0.5));
  const y = escalaLineal([0, maxY], [alto - MARGEN.b, MARGEN.t]);
  const rindeAlgo = barras.some((p) => p.ganancia > 0.5 && y(Math.min(p.puesto, p.total)) - y(p.total) > SEPARACION + 1);

  const xFecha = posicionDeMes(meses, centros, mesFecha);
  const xLlegada = mesLlegada === null ? null : llegaFuera ? ancho : posicionDeMes(meses, centros, mesLlegada);
  // Si llega el mismo mes de su fecha (sin pasarse), es un solo cartel.
  const juntas = mesLlegada !== null && !llegaFuera && mesLlegada <= mesFecha && mesFecha - mesLlegada < 1;
  const carteles = [
    ...(!juntas && xFecha !== null ? [{ id: "fecha", x: xFecha, texto: "Tu fecha", fuerte: false }] : []),
    ...(xLlegada !== null ? [{ id: "llegada", x: xLlegada, texto: juntas ? "Llegás en tu fecha" : llegaFuera ? `Llegás en ${textoLlegada} →` : "Llegás", fuerte: true }] : []),
  ].map((c) => ({ ...c, ancho: c.texto.length * CARTEL.letra + CARTEL.aire }));
  const izquierdas = ubicarCarteles(carteles, ancho);

  const inicial = meses.reduce((mejor, mes, i) => (Math.abs(mes - mesInicial) < Math.abs(meses[mejor]! - mesInicial) ? i : mejor), 0);
  const indice = activa !== null && activa < barras.length ? activa : inicial;
  const elegida = barras[indice]!;

  const textos = barras.map((p) => (p.mes === 0 ? "Hoy" : etiquetaMes(p.mes)));
  // "Hoy" arranca en el borde y el último termina en el borde: se corren para que no se corten.
  const xTexto = centros.map((x, i) => {
    const mitad = (textos[i]!.length * ANCHO_LETRA) / 2;
    return Math.min(Math.max(x, mitad), ancho - mitad);
  });
  const conEtiqueta = new Set(etiquetasDelEje(xTexto, textos, [0, barras.length - 1, inicial], 14));

  const linea = [`M0,${y(barras[0]!.objetivo)}`, ...barras.map((p, i) => `L${centros[i]},${y(p.objetivo)}`), `L${ancho},${y(barras[barras.length - 1]!.objetivo)}`].join("");
  const sube = Math.abs(barras[barras.length - 1]!.objetivo - barras[0]!.objetivo) >= 0.5;
  const nombreLinea = `Meta · ${formatoCorto(barras[0]!.objetivo)}${sube ? " hoy" : ""}`;
  // El nombre va sobre la línea, a la izquierda: tiene que pasar por arriba de su punto más alto en ese tramo.
  const finNombre = nombreLinea.length * 6.6;
  const yNombre = Math.min(...barras.filter((_, i) => i === 0 || centros[i]! < finNombre).map((p) => y(p.objetivo))) - 10;

  const enPunto = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActiva(Math.min(barras.length - 1, Math.max(0, Math.floor((e.clientX - rect.left) / lugar))));
  };
  const conFlechas = (e: KeyboardEvent) => {
    const a = { ArrowRight: indice + 1, ArrowUp: indice + 1, ArrowLeft: indice - 1, ArrowDown: indice - 1, Home: 0, End: barras.length - 1 }[e.key];
    if (a === undefined) return;
    e.preventDefault();
    setActiva(Math.min(barras.length - 1, Math.max(0, a)));
  };

  return (
    <figure className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <p className="text-chico font-medium text-text-2">{elegida.mes === 0 ? "Hoy tenés" : `En ${textos[indice]} vas a tener`}</p>
        <p className="tabular text-cifra">{formatoMonto(elegida.total)}</p>
        <p className="tabular flex min-h-10 flex-wrap content-start gap-x-4 text-chico text-text-2 sm:min-h-5">
          <span className="inline-flex items-center gap-1.5">
            {rindeAlgo && <span aria-hidden className="size-2.5 rounded-[3px] bg-text-3" />}
            {formatoMonto(elegida.puesto)} {elegida.mes === 0 ? "pusiste" : "puestos"}
          </span>
          {rindeAlgo && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-[3px] bg-accent" />
              {formatoMonto(elegida.ganancia)} de rendimiento
            </span>
          )}
        </p>
      </div>

      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Mes del gráfico"
        aria-valuemin={0}
        aria-valuemax={barras.length - 1}
        aria-valuenow={indice}
        aria-valuetext={`${textos[indice]}: ${formatoMonto(elegida.total)}. La meta cuesta ${formatoMonto(elegida.objetivo)}`}
        onKeyDown={conFlechas}
        className="relative w-full touch-pan-y"
        style={{ height: alto }}
      >
        <svg aria-hidden width={ancho} height={alto} onPointerMove={enPunto} onPointerDown={enPunto} onPointerLeave={(e) => e.pointerType === "mouse" && setActiva(null)} className="block max-w-full">
          {barras.map((p, i) => {
            const x = centros[i]! - anchoBarra / 2;
            const tope = y(p.total);
            const puesto = y(Math.min(p.puesto, p.total));
            const rinde = puesto - tope > SEPARACION + 1;
            return (
              <g key={p.mes} opacity={activa !== null && i !== indice ? 0.5 : 1} className="transition-opacity duration-(--duration-micro)">
                <g className="barra-crece" style={{ animationDelay: `${i * 24}ms` }}>
                  <path d={barra(x, anchoBarra, y(0), rinde ? puesto : tope, rinde ? 2 : 6)} fill={p.mes === 0 ? "var(--c-text)" : "var(--c-text-3)"} fillOpacity={p.mes === 0 ? 1 : 0.78} />
                  {rinde && <path d={barra(x, anchoBarra, puesto - SEPARACION, tope, 6)} fill="var(--c-accent)" />}
                </g>
              </g>
            );
          })}

          {carteles.map((c) => (
            <line key={c.id} x1={Math.min(c.x, ancho - 1)} x2={Math.min(c.x, ancho - 1)} y1={CARTEL.alto} y2={y(0)} stroke="var(--c-text)" strokeWidth={1} strokeDasharray={c.fuerte ? undefined : "2 3"} strokeOpacity={llegaFuera && c.fuerte ? 0 : c.fuerte ? 0.9 : 0.6} />
          ))}

          <path d={linea} fill="none" stroke="var(--c-bg)" strokeWidth={5} strokeLinejoin="round" />
          <path d={linea} fill="none" stroke="var(--c-text)" strokeWidth={2} strokeLinejoin="round" />
          <text x={0} y={yNombre} className="tabular fill-text text-[12px] font-semibold" paintOrder="stroke" stroke="var(--c-bg)" strokeWidth={5} strokeLinejoin="round">
            {nombreLinea}
          </text>

          {carteles.map((c, k) => (
            <g key={c.id}>
              <rect x={izquierdas[k]! + 0.5} y={0.5} width={c.ancho - 1} height={CARTEL.alto - 1} rx={CARTEL.alto / 2} fill={c.fuerte ? "var(--c-inverse)" : "var(--c-bg)"} stroke={c.fuerte ? "var(--c-inverse)" : "var(--c-border-strong)"} />
              <text x={izquierdas[k]! + c.ancho / 2} y={16} textAnchor="middle" className={cn("tabular text-[12px] font-semibold", c.fuerte ? "fill-on-inverse" : "fill-text")}>
                {c.texto}
              </text>
            </g>
          ))}

          <line x1={0} x2={ancho} y1={y(0)} y2={y(0)} stroke="var(--c-border-strong)" />
          {barras.map((p, i) =>
            conEtiqueta.has(i) ? (
              <text key={p.mes} x={xTexto[i]} y={alto - 6} textAnchor="middle" className={cn("tabular text-[11px]", i === indice ? "fill-text font-semibold" : "fill-text-2")}>
                {textos[i]}
              </text>
            ) : null,
          )}
        </svg>
      </div>

      {/* Las tablas no se achican a 1 px: el sr-only va en un envoltorio, así no ensancha la página en el celular. */}
      <div className="sr-only">
        <table>
          <caption>Camino a la meta, mes a mes</caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Lo que pusiste</th>
              {rindeAlgo && <th scope="col">Lo que rindió</th>}
              <th scope="col">Lo que tenés</th>
              <th scope="col">Lo que cuesta la meta</th>
            </tr>
          </thead>
          <tbody>
            {barras.map((p, i) => (
              <tr key={p.mes}>
                <th scope="row">{textos[i]}</th>
                <td>{formatoMonto(p.puesto)}</td>
                {rindeAlgo && <td>{formatoMonto(p.ganancia)}</td>}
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
