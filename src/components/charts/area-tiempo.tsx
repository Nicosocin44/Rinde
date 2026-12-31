"use client";

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fechaCorta, mesAnio } from "@/lib/format";
import { useAncho } from "@/lib/use-ancho";
import { conMargen, escalaLineal, ticksLindos } from "./escalas";

const DIA = 86_400_000;
/** Lugar para las fechas, debajo del dibujo. */
const PIE = 26;
/** Lugar para los importes, a la derecha: adentro del dibujo los pisaba la línea. */
const MARGEN = 66;

/** Las marcas del eje: el comienzo de cada mes o, si el rango es corto, cada tantos días. Nunca más de las que entran. */
function marcasDe(desde: number, hasta: number, cupo: number): { t: number; texto: string }[] {
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  const dias = (hasta - desde) / DIA;
  if (dias <= 100) {
    const paso = [1, 2, 7, 14, 28].find((p) => dias / p <= cupo) ?? 28;
    const salida = [];
    for (let t = desde + (paso * DIA) / 2; t < hasta; t += paso * DIA) salida.push({ t, texto: fechaCorta(iso(t), false) });
    return salida;
  }
  const meses: number[] = [];
  const d = new Date(desde);
  for (let k = 1; ; k++) {
    const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, 1);
    if (t >= hasta) break;
    meses.push(t);
  }
  const paso = Math.ceil(meses.length / cupo);
  // Con más de un año y medio, "mar" solo no dice de cuál.
  return meses.filter((_, k) => k % paso === 0).map((t) => ({ t, texto: dias > 500 ? mesAnio(iso(t)) : mesAnio(iso(t)).split("\u00a0")[0]! }));
}

/**
 * Una serie en el tiempo, pintada contra el cero: verde lo que está arriba y rojo lo que está abajo. Lo que vale cada
 * punto no va en un cartelito sobre el dibujo (en el celular lo tapa el dedo): se avisa con `onMirar` y quien lo usa lo
 * escribe arriba. Se recorre con el mouse, con el dedo o con las flechas.
 */
export function AreaTiempo({
  puntos,
  contraCero = true,
  alto,
  eje,
  mirando,
  onMirar,
  nombre,
  lectura,
}: {
  puntos: { fecha: string; valor: number }[];
  /** Sin esto, solo la línea: para una serie que no se mide contra cero. */
  contraCero?: boolean;
  alto: number;
  /** Cómo se escribe un importe en el eje. Vacío: esa línea va sin importe. */
  eje: (v: number) => string;
  /** La fecha del punto que se está mirando. */
  mirando: string | null;
  onMirar: (fecha: string | null) => void;
  /** Qué muestra, para lectores de pantalla. */
  nombre: string;
  /** Lo que dice un punto, para lectores de pantalla. */
  lectura: (fecha: string) => string;
}) {
  const [ref, total] = useAncho<HTMLDivElement>();
  const ancho = Math.max(80, total - MARGEN);
  const [conTeclado, setConTeclado] = useState(false);

  const g = useMemo(() => {
    const v = puntos.map((p) => p.valor);
    const dominio: [number, number] = [Math.min(...v, ...(contraCero ? [0] : [])), Math.max(...v, ...(contraCero ? [0] : []))];
    const y = escalaLineal(conMargen(dominio, 0.1), [alto - PIE, 8]);
    const t = puntos.map((p) => Date.parse(p.fecha));
    const x = escalaLineal([t[0]!, t.at(-1)!], [0, ancho]);
    const xs = t.map(x);
    const punto = (px: number, valor: number) => `${px.toFixed(1)},${y(valor).toFixed(1)}`;
    // Cada tramo hasta el cero, partido donde lo cruza: a favor y en contra van de distinto color.
    const favor: string[] = [];
    const contra: string[] = [];
    if (contraCero)
      for (let k = 1; k < v.length; k++) {
        const [a, b] = [v[k - 1]!, v[k]!];
        const [xa, xb] = [xs[k - 1]!, xs[k]!];
        if (a * b >= 0) (a + b >= 0 ? favor : contra).push(`M${punto(xa, a)}L${punto(xb, b)}L${punto(xb, 0)}L${punto(xa, 0)}Z`);
        else {
          const cruce = xa + (a / (a - b)) * (xb - xa);
          (a > 0 ? favor : contra).push(`M${punto(xa, a)}L${punto(cruce, 0)}L${punto(xa, 0)}Z`);
          (b > 0 ? favor : contra).push(`M${punto(cruce, 0)}L${punto(xb, b)}L${punto(xb, 0)}Z`);
        }
      }
    // La fecha en que arranca va siempre, contra el borde; las marcas que la pisarían, no.
    const inicio = fechaCorta(puntos[0]!.fecha);
    const libre = inicio.length * 6.2 + 12;
    return {
      y,
      xs,
      inicio,
      linea: v.map((n, k) => `${k ? "L" : "M"}${punto(xs[k]!, n)}`).join(""),
      favor: favor.join(""),
      contra: contra.join(""),
      ticks: ticksLindos(dominio[0], dominio[1], 6),
      marcas: marcasDe(t[0]!, t.at(-1)!, Math.max(2, Math.floor(ancho / 90)))
        .map((m) => ({ x: x(m.t), texto: m.texto }))
        .filter((m) => m.x - m.texto.length * 3.1 > libre && m.x < ancho - 16),
    };
  }, [puntos, contraCero, alto, ancho]);

  const ultimo = puntos.length - 1;
  const elegido = mirando ? puntos.findIndex((p) => p.fecha === mirando) : -1;
  const i = elegido >= 0 ? elegido : ultimo;

  const mirar = (e: PointerEvent<HTMLElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let cerca = 0;
    g.xs.forEach((x, k) => {
      if (Math.abs(x - px) < Math.abs(g.xs[cerca]! - px)) cerca = k;
    });
    setConTeclado(false);
    onMirar(puntos[cerca]!.fecha);
  };
  const teclas = (e: KeyboardEvent) => {
    const destino = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, Home: 0, End: ultimo }[e.key];
    if (e.key === "Escape") return onMirar(null);
    if (destino === undefined) return;
    e.preventDefault();
    setConTeclado(true);
    onMirar(puntos[Math.max(0, Math.min(ultimo, destino))]!.fecha);
  };

  const v = puntos[i]!.valor;
  const color = !contraCero ? "var(--c-text)" : v < 0 ? "var(--c-loss)" : "var(--c-gain)";
  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: alto }}>
      <svg aria-hidden width={total} height={alto} className="absolute top-0 left-0 overflow-visible">
        {g.ticks.map((n) => (
          <line key={n} x1={0} x2={ancho} y1={g.y(n)} y2={g.y(n)} stroke={contraCero && n === 0 ? "var(--c-text-3)" : "var(--c-border)"} />
        ))}
        {g.favor && <path d={g.favor} fill="var(--c-gain)" fillOpacity={0.2} />}
        {g.contra && <path d={g.contra} fill="var(--c-loss)" fillOpacity={0.2} />}
        <path d={g.linea} fill="none" stroke="var(--c-text)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {elegido >= 0 && <line x1={g.xs[i]} x2={g.xs[i]} y1={0} y2={alto - PIE} stroke="var(--c-border-strong)" />}
        <circle cx={g.xs[i]} cy={g.y(v)} r={5.5} fill={color} stroke="var(--c-bg)" strokeWidth={2.5} />
      </svg>
      {/* Los importes, a la derecha de su línea; las fechas, abajo. */}
      <div aria-hidden className="tabular pointer-events-none absolute inset-0 text-[11px] leading-none text-text-3">
        {g.ticks.map((n) => (
          <span key={n} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: g.y(n) }}>
            {eje(n)}
          </span>
        ))}
        <span className="absolute bottom-0 left-0 whitespace-nowrap">{g.inicio}</span>
        {g.marcas.map((m) => (
          <span key={m.x} className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap" style={{ left: m.x }}>
            {m.texto}
          </span>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={nombre}
        aria-valuemin={0}
        aria-valuemax={ultimo}
        aria-valuenow={i}
        aria-valuetext={lectura(puntos[i]!.fecha)}
        className="absolute inset-0 cursor-crosshair touch-pan-y rounded-(--radius-control)"
        onKeyDown={teclas}
        onBlur={() => onMirar(null)}
        onPointerDown={mirar}
        onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons ? mirar(e) : undefined)}
        onPointerLeave={() => !conTeclado && onMirar(null)}
        onPointerCancel={() => onMirar(null)}
        onPointerUp={(e) => e.pointerType !== "mouse" && onMirar(null)}
      />
    </div>
  );
}
