"use client";

import { useMemo, useState } from "react";
import { AreaTiempo } from "@/components/charts/area-tiempo";
import { SegmentedControl } from "@/components/ui/segmented";
import { carteraEnElTiempo, sinTramoQuieto, type ResultadoCartera } from "@/lib/cartera/resultado";
import type { DatosCartera } from "@/lib/cartera/repositorio";
import type { AnalisisCartera } from "@/lib/cartera/valuacion";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { fechaCorta, pesosCompacto, simboloMoneda } from "@/lib/format";
import { importe, type Unidad } from "./partes";
import { useSaldos } from "./saldos";

const DIAS = { "1M": 31, "3M": 92, "1A": 366, "5A": 1827, Max: Infinity } as const;
type Rango = keyof typeof DIAS;
const CORTOS = ["1M", "3M", "1A", "5A"] as const;

const dias = (desde: string, hasta: string) => (Date.parse(hasta) - Date.parse(desde)) / 86_400_000;

/**
 * Cuánto venías ganando: lo que valía la cartera cada día menos lo que te había costado hasta ahí. Mostrar cuánto valía
 * confundía: sumar plata hacía subir la línea y parecía una ganancia. Arranca en cero el día de la primera compra (o,
 * si la plata estuvo quieta, cuando empieza a moverse) y termina en el «Ganás» de al lado.
 *
 * Si falta el dólar de alguna compra no se sabe cuánto costó: ahí sí va cuánto valía, y lo dice.
 */
export function GraficoGanancia({ datos, precios, analisis, resultado, unidad }: { datos: DatosCartera; precios: PreciosCartera; analisis: AnalisisCartera; resultado: ResultadoCartera; unidad: Unidad }) {
  const { oculto, m } = useSaldos();
  const [rango, setRango] = useState<Rango>("Max");
  const [mirando, setMirando] = useState<string | null>(null);

  const todos = useMemo(
    () => sinTramoQuieto(carteraEnElTiempo(analisis.serie, resultado, datos.movimientos, datos.activos, unidad, precios.mepDiario)),
    [analisis, resultado, datos, unidad, precios],
  );

  const conCosto = todos.every((p) => p.costo !== null);
  const hasta = todos.at(-1)!.fecha;
  const puntos = useMemo(
    () => todos.filter((p) => dias(p.fecha, hasta) <= DIAS[rango]).map((p) => ({ fecha: p.fecha, valor: conCosto ? p.tenias - p.costo! : p.tenias })),
    [todos, hasta, rango, conCosto],
  );
  // La serie es semanal: menos de un mes no dibuja nada, y un rango más largo que la historia es lo mismo que "Máx".
  const rangos: Rango[] = [...CORTOS.filter((r) => DIAS[r] < dias(todos[0]!.fecha, hasta)), "Max"];
  const titulo = !conCosto ? "Cuánto valía, con lo que fuiste sumando" : resultado.total.ganancia.isNegative() ? "Cuánto venías perdiendo" : "Cuánto venías ganando";
  const vendio = datos.movimientos.some((x) => x.tipo === "venta");

  const empezo = (fecha: string) => fecha === analisis.inicio;
  const plata = (n: number) => m(importe(n, unidad));
  const titular = (fecha: string) => {
    const p = todos.find((x) => x.fecha === fecha)!;
    const cuando = `El ${fechaCorta(fecha, true)}`;
    if (p.costo === null) return `${cuando} tenías ${plata(p.tenias)}`;
    if (empezo(fecha)) return `${cuando} empezaste`;
    const g = p.tenias - p.costo;
    return `${cuando} ${g < 0 ? "perdías" : "ganabas"} ${plata(Math.abs(g))}`;
  };
  const cuenta = (fecha: string) => {
    const p = todos.find((x) => x.fecha === fecha)!;
    if (p.costo !== null && empezo(fecha)) return `Con ${plata(p.costo)}. Desde ahí se cuenta.`;
    return p.costo === null ? "" : `Tenías ${plata(p.tenias)} y te había costado ${plata(p.costo)}.`;
  };

  return (
    <section aria-label="Gráfico de tu cartera" className="grid min-w-0 gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
      {/* Alto fijo: al recorrer el gráfico cambian las palabras y nada se corre. */}
      <div className="flex min-h-17 flex-col gap-1 sm:min-h-12">
        <h2 className="tabular text-[17px] leading-6 font-semibold tracking-[-0.01em]">{mirando ? titular(mirando) : titulo}</h2>
        <p className="tabular text-chico text-text-2">
          {mirando ? cuenta(mirando) : conCosto && `Lo que valía menos lo que te había costado. ${vendio ? "Lo que vendiste ya no cuenta." : "Sumar plata no lo mueve."}`}
        </p>
      </div>
      {rangos.length > 1 && (
        <SegmentedControl
          etiqueta="Rango"
          tamano="sm"
          valor={rango}
          onChange={(r) => {
            setRango(r);
            setMirando(null);
          }}
          opciones={rangos.map((r) => ({ valor: r, etiqueta: r === "Max" ? "Máx" : r }))}
          className="justify-self-start max-lg:order-last"
        />
      )}
      <div className="min-w-0 lg:col-span-2">
        <AreaTiempo
          puntos={puntos}
          contraCero={conCosto}
          alto={204}
          // Con los saldos ocultos se ve la forma y dónde está el cero, no las cifras.
          eje={(v) => (oculto && v !== 0 ? "" : pesosCompacto(v, simboloMoneda(unidad)))}
          mirando={mirando}
          onMirar={setMirando}
          nombre={titulo}
          lectura={(f) => [titular(f), cuenta(f)].filter(Boolean).join(". ")}
        />
      </div>
    </section>
  );
}
