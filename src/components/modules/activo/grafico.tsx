"use client";

import { useEffect, useRef, useState } from "react";
import { PriceChart, type SerieCompacta } from "@/components/charts/price-chart";
import { unirHistoria } from "@/lib/calculos/historia";
import type { VelaCompacta } from "@/lib/calculos";
import type { HistoriaAnterior } from "@/lib/data/servicios/historia";
import { YieldCurve } from "@/components/charts/yield-curve";
import { SegmentedControl } from "@/components/ui/segmented";
import { cn } from "@/lib/cn";
import { fijarMonedaVista } from "@/lib/favoritos/moneda-vista";
import { numero, porcentaje } from "@/lib/format";

export type SerieGrafico = {
  id: string;
  etiqueta: string;
  titulo: string;
  moneda: string;
  serie: SerieCompacta;
  /** Velas diarias: habilitan el gráfico de velas. */
  velas?: VelaCompacta[];
  /** Recorrido del día: habilita el rango "1D". */
  intradia?: VelaCompacta[];
  /** Variación de hoy (fracción), siempre visible al lado del precio. */
  variacionDia?: number | null;
  etiquetaDia?: string;
  /** De dónde traer los años anteriores (para 5A y Máx). Sin esto, la serie ya está completa. */
  historia?: string;
};

/** La serie con los años anteriores adelante. Con velas, la línea sale de sus cierres. */
function conAnterior(s: SerieGrafico, anterior: HistoriaAnterior | undefined): SerieGrafico {
  if (!anterior) return s;
  if ("serie" in anterior) return { ...s, serie: unirHistoria(anterior.serie, s.serie) };
  return { ...s, serie: unirHistoria(anterior.velas.map((v): [string, number] => [v[0], v[4]]), s.serie), velas: unirHistoria(anterior.velas, s.velas ?? []) };
}

/**
 * Gráfico de la ficha, con una o más series para elegir (en pesos / en dólares). En dólares se ve si el activo le ganó
 * a la devaluación, que en pesos queda escondida. El selector va arriba del gráfico: en 375 px no entra al lado de los rangos.
 */
export function GraficoActivo({ series, estirar }: { series: SerieGrafico[]; estirar?: boolean }) {
  const validas = series.filter((s) => s.serie.length > 1);
  const [id, setId] = useState(validas[0]?.id ?? "");
  // Los años anteriores de cada serie, cuando alguien los pidió.
  const [anteriores, setAnteriores] = useState<Record<string, HistoriaAnterior>>({});
  const pedidos = useRef(new Map<string, Promise<void>>());
  const elegida = validas.find((s) => s.id === id) ?? validas[0];
  const anterior = elegida && anteriores[elegida.id];
  const actual = elegida && conAnterior(elegida, anterior);
  const pedirHistoria = (serie: string, url: string) => {
    const enCurso = pedidos.current.get(serie);
    if (enCurso) return enCurso;
    const pedido = (async () => {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`La historia respondió ${r.status}`);
      const datos = (await r.json()) as HistoriaAnterior;
      setAnteriores((a) => ({ ...a, [serie]: datos }));
    })().finally(() => pedidos.current.delete(serie));
    pedidos.current.set(serie, pedido);
    return pedido;
  };
  // La moneda que se está mirando: "★ Seguir" suma el activo a Siguiendo en esa moneda.
  const monedaVista = actual ? (actual.moneda === "US$" ? "USD" : "ARS") : null;
  useEffect(() => {
    fijarMonedaVista(monedaVista);
    return () => fijarMonedaVista(null);
  }, [monedaVista]);
  if (!actual) return null;
  return (
    <div className={cn("flex flex-col gap-4", estirar && "flex-1")}>
      {validas.length > 1 && (
        <SegmentedControl etiqueta="Moneda del gráfico" tamano="sm" className="self-start" valor={actual.id} onChange={setId} opciones={validas.map((s) => ({ valor: s.id, etiqueta: s.etiqueta }))} />
      )}
      <PriceChart
        key={actual.id}
        serie={actual.serie}
        velas={actual.velas}
        intradia={actual.intradia}
        variacionDia={actual.variacionDia}
        etiquetaDia={actual.etiquetaDia}
        titulo={actual.titulo}
        rangoInicial="1A"
        alto={320}
        estirar={estirar}
        moneda={actual.moneda}
        pedirHistoria={actual.historia && !anterior ? () => pedirHistoria(actual.id, actual.historia!) : undefined}
      />
    </div>
  );
}

/** Curva de LECAPs y BONCAPs (días contra TEA) con la letra de la ficha marcada. */
export function CurvaConLetra({ letras, ajuste, ticker }: { letras: { id: string; dias: number; tea: number }[]; ajuste: { dias: number; tea: number }[]; ticker: string }) {
  const [marcada, setMarcada] = useState<string | null>(ticker);
  return (
    <YieldCurve
      alto={260}
      puntos={letras.map((l) => ({ id: l.id, x: l.dias, y: l.tea, etiqueta: l.id }))}
      ajuste={ajuste.map((p) => ({ x: p.dias, y: p.tea }))}
      seleccionado={marcada}
      onSeleccionar={(v) => setMarcada(v ?? ticker)}
      formatoY={(v) => porcentaje(v, 1)}
      formatoX={(v) => `${numero(v, 0)} días`}
    />
  );
}
