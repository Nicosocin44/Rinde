"use client";

import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type Logical,
  type MouseEventParams,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";
import { Cifra } from "@/components/ui/cifra";
import { Delta } from "@/components/ui/delta";
import { Destello } from "@/components/ui/destello";
import { SegmentedControl } from "@/components/ui/segmented";
import { fechaCorta, hora, numero } from "@/lib/format";
import type { VelaCompacta } from "@/lib/calculos";
import { indiceCercano, tramoEntre, type Tramo } from "@/lib/calculos/tramo";
import { usePreferencias } from "@/lib/preferencias";
import { cn } from "@/lib/cn";

export type Rango = "1D" | "1S" | "1M" | "3M" | "1A" | "5A" | "Max";
const DIAS_RANGO: Record<Exclude<Rango, "1D">, number> = { "1S": 7, "1M": 31, "3M": 92, "1A": 366, "5A": 1827, Max: Infinity };
const RANGOS: { valor: Rango; etiqueta: string }[] = [
  { valor: "1D", etiqueta: "1D" },
  { valor: "1S", etiqueta: "1S" },
  { valor: "1M", etiqueta: "1M" },
  { valor: "3M", etiqueta: "3M" },
  { valor: "1A", etiqueta: "1A" },
  { valor: "5A", etiqueta: "5A" },
  { valor: "Max", etiqueta: "Máx" },
];

/** Serie compacta: [fecha ISO, valor]. */
export type SerieCompacta = [string, number][];
export type { VelaCompacta };

export type TipoGrafico = "area" | "linea" | "velas";
const CLAVE_TIPO = "rinde.tipo-grafico";

/** Un tramo elegido en el gráfico, con dónde se dibujan sus dos puntas (en píxeles, dentro del gráfico). */
type TramoVisible = Tramo & { a: { x: number; y: number }; b: { x: number; y: number }; alto: number };

function leerColor(nombre: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

/** La librería dibuja la hora en UTC: corremos el recorrido del día a hora argentina (UTC−3) para el eje. */
const DESFASE_AR = -3 * 3600;
const aTiempo = (iso: string, conHora: boolean) => (Math.floor(Date.parse(iso) / 1000) + (conHora ? DESFASE_AR : 0)) as UTCTimestamp;

/** En los rangos largos, una vela por semana (con más de mil velas diarias no se lee nada). */
function porSemana(velas: VelaCompacta[]): VelaCompacta[] {
  const grupos = new Map<string, VelaCompacta>();
  for (const v of velas) {
    const d = new Date(`${v[0].slice(0, 10)}T00:00:00Z`);
    const lunes = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
    const g = grupos.get(lunes);
    if (!g) grupos.set(lunes, [lunes, v[1], v[2], v[3], v[4]]);
    else grupos.set(lunes, [lunes, g[1], Math.max(g[2], v[2]), Math.min(g[3], v[3]), v[4]]);
  }
  return [...grupos.values()];
}

/**
 * Gráfico de precio con encabezado vivo (TradingView Lightweight Charts, con los colores de nuestro sistema).
 * - Interacción firma 3: al pasar el cursor o el dedo, la cifra del encabezado cambia al valor de ese momento.
 * - Área, línea o velas (si hay apertura, máximo y mínimo); la elección se recuerda en el navegador.
 * - Rango "1D" con el recorrido del día, cuando la fuente lo tiene.
 * - Con `variacionDia`, la variación de hoy queda siempre visible al lado de la del período.
 * - Tramo (como Google Finance): arrastrando el mouse, o tocando con dos dedos, se marcan dos fechas y el encabezado
 *   dice cuánto subió o bajó entre ellas.
 * - Con `pedirHistoria`, los años anteriores se traen al elegir 5A o Máx. Hasta que llegan queda el período de antes.
 */
export function PriceChart({
  serie,
  velas,
  intradia,
  variacionDia,
  etiquetaDia = "hoy",
  titulo,
  rangoInicial = "3M",
  alto = 320,
  moneda = "$",
  decimales = 2,
  formato,
  className,
  acciones,
  variacionEn = "porcentaje",
  tono = "direccion",
  compacto = false,
  integrado = false,
  rangosVisibles,
  referencia,
  pedirHistoria,
}: {
  /** Sin cifra ni variación en el encabezado (cuando la serie no es un precio, como el valor de una cartera con aportes). */
  compacto?: boolean;
  /** Dentro de un panel que ya dice la cifra: arriba una sola línea (el título o, al tocar, la fecha y su valor) y los rangos abajo. */
  integrado?: boolean;
  /** Los rangos que se ofrecen (todos, si no se dice). Con uno solo, no hay nada que elegir y no se muestran. */
  rangosVisibles?: Rango[];
  /** Solo con `integrado`: otra línea en la misma escala, gris y fina, con las mismas fechas que la serie. Las dos llevan su nombre arriba. */
  referencia?: { serie: SerieCompacta; etiqueta: string };
  /** "puntos": la variación es una diferencia en pp (para series que ya son porcentajes, como la brecha). */
  variacionEn?: "porcentaje" | "puntos";
  /** "direccion": verde o rojo según el período. "neutro": color de marca (cuando subir no es bueno ni malo). */
  tono?: "direccion" | "neutro";
  serie: SerieCompacta;
  /** Velas diarias (habilitan el gráfico de velas). */
  velas?: VelaCompacta[];
  /** Recorrido del día (habilita el rango "1D"). */
  intradia?: VelaCompacta[];
  /** Variación de hoy (fracción), siempre visible en el encabezado. */
  variacionDia?: number | null;
  /** Cómo se nombra el período de `variacionDia` ("hoy", "en 24 h"). */
  etiquetaDia?: string;
  titulo: React.ReactNode;
  rangoInicial?: Rango;
  alto?: number;
  moneda?: string | null;
  decimales?: number;
  formato?: (v: number) => string;
  className?: string;
  acciones?: React.ReactNode;
  /** La serie trae solo lo reciente: pide los años anteriores y los suma a `serie`. Falla si no se pudo. */
  pedirHistoria?: () => Promise<void>;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const grafico = useRef<IChartApi | null>(null);
  const serieApi = useRef<ISeriesApi<SeriesType> | null>(null);
  const referenciaApi = useRef<ISeriesApi<"Line"> | null>(null);
  const hayReferencia = integrado && (referencia?.serie.length ?? 0) > 1;
  const hayIntradia = (intradia?.length ?? 0) > 1;
  const [rango, setRango] = useState<Rango>(rangoInicial === "1D" && !hayIntradia ? "1M" : rangoInicial);
  // Mientras llegan los años anteriores: el rango que se eligió y, si no llegaron, el aviso.
  const [pendiente, setPendiente] = useState<Rango | null>(null);
  const [sinHistoria, setSinHistoria] = useState(false);
  const ultimoElegido = useRef<Rango | null>(null);
  // Arranca en "área" (igual en el servidor y en el navegador) y después toma la elección guardada.
  const [tipoElegido, setTipoElegido] = useState<TipoGrafico>("area");
  useEffect(() => {
    try {
      const t = window.localStorage.getItem(CLAVE_TIPO);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferencia guardada: solo existe en el navegador
      if (t === "linea" || t === "velas") setTipoElegido(t);
    } catch {
      // Sin almacenamiento (modo privado): queda en área.
    }
  }, []);
  const [scrub, setScrub] = useState<{ valor: number; fecha: string; referencia: number | null } | null>(null);
  // El tramo: lo que está dibujado ([fecha, valor], el cierre en las velas), dónde se apretó el mouse y dónde están los dedos.
  const [tramo, setTramo] = useState<TramoVisible | null>(null);
  const dibujados = useRef<[string, number][]>([]);
  const arrastre = useRef<number | null>(null);
  const dedos = useRef(new Map<number, number>());
  const { tema, coloresAlt } = usePreferencias();
  const formatoRef = useRef(formato);
  useEffect(() => {
    formatoRef.current = formato;
  }, [formato]);

  const esDia = rango === "1D" && hayIntradia;
  const hayVelas = esDia ? true : (velas?.length ?? 0) > 1;
  const tipo: TipoGrafico = tipoElegido === "velas" && !hayVelas ? "area" : tipoElegido;

  const elegirTipo = (t: TipoGrafico) => {
    setTipoElegido(t);
    try {
      window.localStorage.setItem(CLAVE_TIPO, t);
    } catch {
      // Sin almacenamiento (modo privado): la elección dura lo que dura la página.
    }
  };

  // Puntos del período elegido: [fecha, cierre] y, si hay, sus velas.
  const { puntos, velasVisibles } = useMemo(() => {
    if (esDia && intradia) return { puntos: intradia.map((v): [string, number] => [v[0], v[4]]), velasVisibles: intradia };
    const ultima = serie.at(-1)?.[0];
    if (!ultima || rango === "Max" || rango === "1D") return { puntos: serie, velasVisibles: velas ?? [] };
    const desde = new Date(Date.parse(ultima) - DIAS_RANGO[rango] * 86_400_000).toISOString().slice(0, 10);
    return { puntos: serie.filter(([f]) => f >= desde), velasVisibles: (velas ?? []).filter((v) => v[0] >= desde) };
  }, [serie, velas, intradia, rango, esDia]);

  const actual = puntos.at(-1);
  const inicial = esDia && intradia ? ([intradia[0]![0], intradia[0]![1]] as [string, number]) : puntos[0];
  const cambio = (a: number, b: number) => (variacionEn === "puntos" ? a - b : b > 0 ? a / b - 1 : null);
  const variacion = actual && inicial ? cambio(actual[1], inicial[1]) : null;
  const sube = (variacion ?? 0) >= 0;

  // Crear el gráfico una vez.
  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, fontFamily: "var(--font-inter), system-ui", fontSize: 11, attributionLogo: true },
      grid: { vertLines: { visible: false }, horzLines: { style: LineStyle.Solid } },
      // En un panel el gráfico es bajo: abajo queda lugar para el logo de TradingView, que si no tapa la línea, y no se
      // dibuja un número que no entre entero.
      rightPriceScale: { borderVisible: false, ...(integrado ? { scaleMargins: { top: 0.06, bottom: 0.2 }, entireTextOnly: true } : { scaleMargins: { top: 0.12, bottom: 0.08 } }) },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, lockVisibleTimeRangeOnResize: true },
      crosshair: { mode: CrosshairMode.Magnet, horzLine: { visible: false, labelVisible: false }, vertLine: { labelVisible: false, style: LineStyle.Solid, width: 1 } },
      handleScale: false,
      handleScroll: false,
      localization: { locale: "es-AR", timeFormatter: (t: Time) => fechaCorta(new Date((t as number) * 1000).toISOString().slice(0, 10)), priceFormatter: (p: number) => (formatoRef.current ? formatoRef.current(p) : numero(p, p >= 1000 ? 0 : 2)) },
    });
    grafico.current = chart;
    return () => {
      chart.remove();
      grafico.current = null;
      serieApi.current = null;
      referenciaApi.current = null;
    };
  }, [integrado]);

  // La serie según el tipo (área, línea o velas). Se recrea al cambiar de tipo.
  useEffect(() => {
    const chart = grafico.current;
    if (!chart) return;
    const s: ISeriesApi<SeriesType> =
      tipo === "velas"
        ? chart.addSeries(CandlestickSeries, { priceLineVisible: false, lastValueVisible: false })
        : tipo === "linea"
          ? chart.addSeries(LineSeries, { lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerRadius: 4, crosshairMarkerBorderWidth: 2 })
          : chart.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerRadius: 4, crosshairMarkerBorderWidth: 2 });
    serieApi.current = s;
    const alMover = (p: MouseEventParams<Time>) => {
      const dato = p.seriesData.get(s) as { value?: number; close?: number } | undefined;
      const valor = dato?.value ?? dato?.close;
      if (!p.time || !valor) {
        setScrub(null);
        return;
      }
      const segundos = (p.time as number) - (esDia ? DESFASE_AR : 0);
      const otra = referenciaApi.current ? (p.seriesData.get(referenciaApi.current) as { value?: number } | undefined)?.value : undefined;
      setScrub({ valor, fecha: new Date(segundos * 1000).toISOString(), referencia: otra ?? null });
    };
    chart.subscribeCrosshairMove(alMover);
    return () => {
      if (serieApi.current === s) serieApi.current = null;
      // Si el gráfico ya se destruyó (al salir de la página), la serie se fue con él.
      if (grafico.current !== chart) return;
      chart.unsubscribeCrosshairMove(alMover);
      chart.removeSeries(s);
    };
  }, [tipo, esDia]);

  // La línea de referencia, si hay. Va después de la serie: se dibuja encima del relleno.
  useEffect(() => {
    const chart = grafico.current;
    if (!chart || !hayReferencia) return;
    const r = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerRadius: 3, crosshairMarkerBorderWidth: 1 });
    referenciaApi.current = r;
    return () => {
      if (referenciaApi.current === r) referenciaApi.current = null;
      if (grafico.current === chart) chart.removeSeries(r);
    };
  }, [tipo, esDia, hayReferencia]);

  // Colores: dependen del tema, del tipo y de la dirección del período.
  useEffect(() => {
    const chart = grafico.current;
    const s = serieApi.current;
    if (!chart || !s) return;
    const color = leerColor(tono === "neutro" ? "--c-accent" : sube ? "--c-gain" : "--c-loss");
    chart.applyOptions({
      layout: { textColor: leerColor("--c-text-3") },
      grid: { horzLines: { color: leerColor("--c-border") } },
      // Con dos líneas, arriba van los dos importes y la fecha se lee en el eje, debajo del dedo: las tres cosas en una
      // fila no entran en un celular angosto.
      crosshair: { vertLine: { color: leerColor("--c-border-strong"), labelVisible: hayReferencia, labelBackgroundColor: leerColor("--c-inverse") } },
      timeScale: { timeVisible: esDia, secondsVisible: false },
    });
    const gris = leerColor("--c-text-3");
    referenciaApi.current?.applyOptions({ color: gris, crosshairMarkerBackgroundColor: gris, crosshairMarkerBorderColor: leerColor("--c-surface") });
    if (tipo === "velas") {
      const sube_ = leerColor("--c-gain");
      const baja = leerColor("--c-loss");
      s.applyOptions({ upColor: sube_, downColor: baja, borderUpColor: sube_, borderDownColor: baja, wickUpColor: sube_, wickDownColor: baja });
    } else if (tipo === "linea") {
      s.applyOptions({ color, crosshairMarkerBackgroundColor: color, crosshairMarkerBorderColor: leerColor("--c-surface") });
    } else {
      s.applyOptions({ lineColor: color, topColor: hexConAlfa(color, 0.16), bottomColor: hexConAlfa(color, 0), crosshairMarkerBackgroundColor: color, crosshairMarkerBorderColor: leerColor("--c-surface") });
    }
  }, [tema, coloresAlt, sube, tono, tipo, esDia, hayReferencia]);

  // Datos.
  useEffect(() => {
    const s = serieApi.current;
    if (!s) return;
    if (tipo === "velas") {
      const lista = !esDia && (rango === "5A" || rango === "Max") ? porSemana(velasVisibles) : velasVisibles;
      s.setData(lista.map((v) => ({ time: aTiempo(v[0], esDia), open: v[1], high: v[2], low: v[3], close: v[4] })));
      dibujados.current = lista.map((v): [string, number] => [v[0], v[4]]);
    } else {
      s.setData(puntos.map(([f, v]) => ({ time: aTiempo(f, esDia), value: v })));
      dibujados.current = puntos;
    }
    const desde = puntos[0]?.[0] ?? "";
    referenciaApi.current?.setData((referencia?.serie ?? []).filter(([f]) => f >= desde).map(([f, v]) => ({ time: aTiempo(f, esDia), value: v })));
    grafico.current?.timeScale().fitContent();
  }, [puntos, velasVisibles, tipo, esDia, rango, referencia, hayReferencia]);

  // ── Tramo: dos puntos del gráfico y cuánto cambió entre ellos ──
  /** El dato dibujado más cercano a una posición horizontal (en píxeles, dentro del gráfico). */
  const indiceEn = (x: number) => {
    const l = grafico.current?.timeScale().coordinateToLogical(x);
    return l === null || l === undefined ? null : indiceCercano(l, dibujados.current.length);
  };
  const marcar = (i: number | null, j: number | null) => {
    const chart = grafico.current;
    const s = serieApi.current;
    const t = i === null || j === null ? null : tramoEntre(dibujados.current, i, j, variacionEn);
    if (!chart || !s || !t || i === null || j === null) return setTramo(null);
    const [ia, ib] = i < j ? [i, j] : [j, i];
    const xa = chart.timeScale().logicalToCoordinate(ia as Logical);
    const xb = chart.timeScale().logicalToCoordinate(ib as Logical);
    const ya = s.priceToCoordinate(t.desde[1]);
    const yb = s.priceToCoordinate(t.hasta[1]);
    if (xa === null || xb === null || ya === null || yb === null) return setTramo(null);
    setTramo({ ...t, a: { x: xa, y: ya }, b: { x: xb, y: yb }, alto: alto - chart.timeScale().height() });
  };
  const xEn = (e: React.PointerEvent<HTMLElement>) => e.clientX - e.currentTarget.getBoundingClientRect().left;
  /** Compu: apretar y arrastrar. Celular: dos dedos (con uno solo se sigue viendo cada fecha). */
  const alApretar = (e: React.PointerEvent<HTMLDivElement>) => {
    // Con la línea de lo que costó, la serie también sube al sumar plata: "subió 150 % entre estas fechas" confundiría.
    if (hayReferencia) return;
    if (e.pointerType === "mouse") {
      if (e.button !== 0) return;
      arrastre.current = indiceEn(xEn(e));
      setTramo(null);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (e.pointerType === "touch") {
      dedos.current.set(e.pointerId, xEn(e));
      if (dedos.current.size === 2) {
        const [x1, x2] = [...dedos.current.values()];
        marcar(indiceEn(x1!), indiceEn(x2!));
      }
    }
  };
  const alMoverPuntero = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && arrastre.current !== null) marcar(arrastre.current, indiceEn(xEn(e)));
    else if (e.pointerType === "touch" && dedos.current.has(e.pointerId)) {
      dedos.current.set(e.pointerId, xEn(e));
      if (dedos.current.size === 2) {
        const [x1, x2] = [...dedos.current.values()];
        marcar(indiceEn(x1!), indiceEn(x2!));
      }
    }
  };
  /** Al soltar el mouse el tramo queda a la vista (hasta otro clic o hasta salir del gráfico); al levantar un dedo, se va. */
  const alSoltar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") arrastre.current = null;
    else if (e.pointerType === "touch") {
      dedos.current.delete(e.pointerId);
      setTramo(null);
    }
  };
  const alSalir = () => {
    setScrub(null);
    if (arrastre.current === null) setTramo(null);
  };
  const elegirRango = async (r: Rango) => {
    ultimoElegido.current = r;
    setTramo(null);
    setSinHistoria(false);
    if (pedirHistoria && (r === "5A" || r === "Max")) {
      setPendiente(r);
      const llego = await pedirHistoria().then(
        () => true,
        () => false,
      );
      // Mientras tanto eligió otro rango: manda ese.
      if (ultimoElegido.current !== r) return;
      if (!llego) {
        setPendiente(null);
        setSinHistoria(true);
        return;
      }
    }
    setPendiente(null);
    setRango(r);
  };
  const fechaTramo = (iso: string) => (esDia ? hora(iso) : fechaCorta(iso.slice(0, 10)));
  /** "+$ 20,20" o "−US$ 1.234": la diferencia del tramo, en la unidad de la serie. */
  const diferenciaTexto = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${formato ? formato(Math.abs(v)) : `${moneda ? `${moneda} ` : ""}${numero(Math.abs(v), decimales)}`}`;
  const colorTramo = !tramo || tono === "neutro" ? "accent" : tramo.diferencia >= 0 ? "gain" : "loss";

  const mostrado = tramo?.hasta[1] ?? scrub?.valor ?? actual?.[1] ?? null;
  const variacionMostrada = scrub && inicial ? cambio(scrub.valor, inicial[1]) : variacion;
  const rangos = RANGOS.filter((r) => (r.valor !== "1D" || hayIntradia) && (!rangosVisibles || rangosVisibles.includes(r.valor)));
  const tipos: { valor: TipoGrafico; etiqueta: string }[] = [
    { valor: "area", etiqueta: "Área" },
    { valor: "linea", etiqueta: "Línea" },
    ...(hayVelas ? [{ valor: "velas" as const, etiqueta: "Velas" }] : []),
  ];
  const fechaScrub = (iso: string) => (esDia ? `a las ${hora(iso)}` : `al ${fechaCorta(iso.slice(0, 10), true)}`);
  const mostrarDia = variacionDia !== undefined && variacionDia !== null && !esDia;

  const selectorRango = rangos.length > 1 && <SegmentedControl etiqueta="Rango" tamano="sm" valor={pendiente ?? rango} onChange={elegirRango} opciones={rangos} />;
  /** Con la cifra en otro lado: qué se está mirando, en una línea. */
  const lectura = tramo ? (
    <span className="inline-flex items-center gap-1.5">
      {fechaTramo(tramo.desde[0])} → {fechaTramo(tramo.hasta[0])}: <Delta valor={tramo.variacion} tipo={variacionEn === "puntos" ? "puntos" : "porcentaje"} className="font-medium" />
    </span>
  ) : scrub ? (
    <>
      {esDia ? hora(scrub.fecha) : fechaCorta(scrub.fecha.slice(0, 10), true)}: <span className="font-medium text-text">{formato ? formato(scrub.valor) : `${moneda ?? ""} ${numero(scrub.valor, decimales)}`}</span>
    </>
  ) : null;

  const enTexto = (v: number) => (formato ? formato(v) : `${moneda ?? ""}\u00a0${numero(v, decimales)}`);

  return (
    <div className={cn("@container flex flex-col", integrado ? "gap-2" : "gap-5", className)}>
      {/*
        Los botones (tipo y rango) van al lado del precio solo si el gráfico es ancho (46rem) y, si no, en su propia fila:
        lo decide el ancho del gráfico, no el largo del texto, así no pasan de una a dos filas al tocar un rango (el texto
        de la variación cambia). Siempre en una sola fila: en el celular, donde no entran, se desliza de costado.
      */}
      {integrado ? (
        hayReferencia && referencia ? (
          // Qué es cada línea; al recorrer el gráfico, cuánto daba cada una ese día. En una sola fila: nada se corre.
          <p className="tabular flex min-h-5 flex-wrap items-center gap-x-3 text-chico whitespace-nowrap text-text-2">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-3 rounded-full bg-accent" />
              {scrub ? <span className="font-medium text-text">{enTexto(scrub.valor)}</span> : titulo}
            </span>
            {(!scrub || scrub.referencia !== null) && (
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-0.5 w-3 rounded-full bg-text-3" />
                {scrub ? enTexto(scrub.referencia!) : referencia.etiqueta}
              </span>
            )}
          </p>
        ) : (
          <p className="tabular min-h-5 text-chico text-text-2">{lectura ?? titulo}</p>
        )
      ) : (
      <div className="flex flex-col gap-4 @min-[46rem]:flex-row @min-[46rem]:items-end @min-[46rem]:justify-between">
        {compacto ? (
          <div className="flex min-w-0 flex-col gap-1">
            <div className="text-label">{titulo}</div>
            <p className="tabular h-5 text-chico text-text-2">
              {lectura ?? (
                <>
                  <span className="[@media(pointer:coarse)]:hidden">Pasá el cursor para ver cada fecha</span>
                  <span className="hidden [@media(pointer:coarse)]:inline">Tocá el gráfico para ver cada fecha</span>
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-1">
            <div className="text-label">{titulo}</div>
            {/* El destello sigue al último precio (el que se actualiza solo), no al que se ve al pasar el cursor. */}
            <Destello valor={actual?.[1] ?? null} className="self-start">
              {formato ? <span className="tabular text-cifra">{mostrado !== null ? formato(mostrado) : "—"}</span> : <Cifra valor={mostrado} moneda={moneda} decimales={decimales} className="text-cifra" />}
            </Destello>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-chico text-text-2">
              {tramo ? (
                <span className="inline-flex flex-wrap items-center gap-x-1.5">
                  <Delta valor={tramo.variacion} tipo={variacionEn === "puntos" ? "puntos" : "porcentaje"} className={cn("font-semibold", tono === "neutro" && "!text-text-2")} />
                  {variacionEn !== "puntos" && <span className={cn("tabular", tono === "neutro" ? "text-text-2" : tramo.diferencia >= 0 ? "text-gain" : "text-loss")}>({diferenciaTexto(tramo.diferencia)})</span>}
                  <span>
                    del {fechaTramo(tramo.desde[0])} al {fechaTramo(tramo.hasta[0])}
                  </span>
                </span>
              ) : (
                <>
              {mostrarDia && !scrub && (
                <span className="inline-flex items-center gap-1.5">
                  <Delta valor={variacionDia} tipo={variacionEn === "puntos" ? "puntos" : "porcentaje"} className={cn("font-semibold", tono === "neutro" && "!text-text-2")} />
                  <span>{etiquetaDia}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Delta valor={variacionMostrada} tipo={variacionEn === "puntos" ? "puntos" : "porcentaje"} className={tono === "neutro" ? "!text-text-2" : undefined} />
                <span>{scrub ? fechaScrub(scrub.fecha) : esDia ? etiquetaDia : `en ${nombreRango(rango)}`}</span>
              </span>
                </>
              )}
            </p>
          </div>
        )}
        <div className="carril flex max-w-full items-center gap-2 overflow-x-auto *:shrink-0 @min-[46rem]:shrink-0 @min-[46rem]:overflow-visible @min-[46rem]:mask-none">
          {acciones}
          {!compacto && <SegmentedControl etiqueta="Tipo de gráfico" tamano="sm" valor={tipo} onChange={elegirTipo} opciones={tipos} />}
          {selectorRango}
        </div>
      </div>
      )}
      <div className="flex flex-col gap-2">
        <div
          style={{ height: alto }}
          aria-busy={pendiente !== null}
          className={cn("relative w-full touch-pan-y transition-opacity duration-200 select-none", pendiente && "opacity-40")}
          onPointerDown={alApretar}
          onPointerMove={alMoverPuntero}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onPointerLeave={alSalir}
        >
          <div ref={contenedor} className="absolute inset-0" />
          {tramo && (
            // Las dos fechas (líneas punteadas), el tramo sombreado y sus dos puntas sobre la línea.
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height: tramo.alto }}>
              <div
                className={cn("absolute inset-y-0", colorTramo === "gain" ? "bg-gain/10" : colorTramo === "loss" ? "bg-loss/10" : "bg-accent/10")}
                style={{ left: tramo.a.x, width: Math.max(0, tramo.b.x - tramo.a.x) }}
              />
              {[tramo.a, tramo.b].map((p, i) => (
                <div key={i}>
                  <div className="absolute inset-y-0 border-l border-dashed border-text-3" style={{ left: p.x }} />
                  <div
                    className={cn("absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface", colorTramo === "gain" ? "bg-gain" : colorTramo === "loss" ? "bg-loss" : "bg-accent")}
                    style={{ left: p.x, top: p.y }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        {integrado ? (
          selectorRango && <div className="flex">{selectorRango}</div>
        ) : (
        <p aria-live="polite" className="text-micro text-text-3">
          {pendiente ? (
            "Trayendo los años anteriores…"
          ) : sinHistoria ? (
            <span className="text-text-2">No pudimos traer los años anteriores. Probá de nuevo en un rato.</span>
          ) : (
            <>
              <span className="[@media(pointer:coarse)]:hidden">Arrastrá sobre el gráfico para ver cuánto subió o bajó entre dos fechas.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Tocá el gráfico con dos dedos para ver cuánto subió o bajó entre dos fechas.</span>
            </>
          )}
        </p>
        )}
      </div>
    </div>
  );
}

function nombreRango(r: Rango) {
  return { "1D": "el día", "1S": "la semana", "1M": "el mes", "3M": "3 meses", "1A": "el año", "5A": "5 años", Max: "toda la serie" }[r];
}

function hexConAlfa(color: string, alfa: number) {
  const hex = color.replace("#", "");
  if (hex.length !== 6) return color;
  const n = parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
}
