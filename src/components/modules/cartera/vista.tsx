"use client";

import { Download, FileJson, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TARIFARIOS_BROKERS } from "@data/ar/comisiones-brokers";
import { PRO_ACTIVO } from "@/config/pro";
import { BarrasRendimiento } from "@/components/charts/barras-rendimiento";
import { PriceChart, type Rango } from "@/components/charts/price-chart";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/estados";
import { EstadoDiscreto } from "@/components/ui/estado-dato";
import { MenuOpciones } from "@/components/ui/menu";
import { SegmentedControl } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import type { Activo } from "@/lib/calculos/cartera";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import { movimientosACsv, type DatosCartera } from "@/lib/cartera/repositorio";
import { cobros, comisionesPagadas } from "@/lib/cartera/resumenes";
import { costoEnElTiempo, resultadoCartera, type ResultadoCartera } from "@/lib/cartera/resultado";
import { rendimientoMensualCartera, type AnalisisCartera } from "@/lib/cartera/valuacion";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { ideasDeCartera } from "@/lib/insights/cartera";
import { abrirPro, tieneProGuardado } from "@/lib/pro/cliente";
import { MASCARA } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CargarCartera, type PasoCarga } from "./cargar";
import { CuentaCartera } from "./cuenta";
import { DetalleActivo } from "./detalle";
import { Movimientos, useFilas } from "./movimientos";
import { OpcionesDeCarga, type Via } from "./opciones-carga";
import { Comparacion, Ideas, LoQueTenes, Reparto, Resumen, type Unidad } from "./partes";
import { CobrosCartera, ComisionesCartera, idsParaNoticias, NoticiasCartera } from "./resumenes";
import { useSaldos } from "./saldos";
import { useCartera } from "./use-cartera";

/** Las tres solapas: qué tenés, cada compra y cada venta, y cómo te fue. */
type Ver = "tenes" | "movimientos" | "resultado";
const VER: Ver[] = ["tenes", "movimientos", "resultado"];

/** `?cargar=`: el panel abierto de entrada. `1` es de los enlaces viejos: abre la carga a mano. */
function pasoDe(param: string | null): PasoCarga | null {
  if (param === "1") return "mano";
  return param === "elegir" || param === "foto" || param === "archivo" || param === "mano" ? param : null;
}

/** Debajo de las ideas: con Pro, dónde se apagan los avisos por mail; sin Pro, que existen. */
function IdeasPorMail({ recibe }: { recibe: boolean }) {
  return (
    <p className="text-chico text-text-2" data-testid="ideas-por-mail">
      {recibe ? "Lo que vence y la plata quieta también te lo avisamos por mail. " : "Con Rinde Pro te avisamos por mail lo que vence y la plata que podría rendir más. "}
      {recibe ? (
        <Link href="/alertas" className="font-medium text-accent hover:underline">
          Cambiarlo
        </Link>
      ) : (
        <button type="button" onClick={abrirPro} className="font-medium text-accent hover:underline">
          Ver Rinde Pro
        </button>
      )}
    </p>
  );
}

function bajarCopia(datos: DatosCartera, formato: "json" | "csv") {
  const contenido = formato === "json" ? JSON.stringify({ ...datos, exportado: new Date().toISOString() }, null, 2) : movimientosACsv(datos);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenido], { type: formato === "json" ? "application/json" : "text/csv" }));
  a.download = `cartera-${new Date().toISOString().slice(0, 10)}.${formato}`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function CarteraVista() {
  const params = useSearchParams();
  const forzado = params.get("estado");
  const { datos, estado, precios, errorPrecios, analisis, recargar, guardar, repo, sesion, subidos } = useCartera();
  const [unidad, setUnidad] = useState<Unidad>("ARS");
  const [ver, setVer] = useState<Ver>(() => VER.find((v) => v === params.get("ver")) ?? "tenes");
  const [paso, setPaso] = useState<PasoCarga | null>(() => pasoDe(params.get("cargar")));
  /** Al cargar otro movimiento desde el detalle de un activo: ya se sabe de cuál. */
  const [deActivo, setDeActivo] = useState<Activo | undefined>();
  const [elegido, setElegido] = useState<string | null>(null);
  const toast = useToast();
  const conCuenta = sesion.estado === "con";
  const propia = estado === "propia";

  // Al iniciar sesión, lo que había en este navegador se suma a la cuenta.
  useEffect(() => {
    if (subidos) toast(subidos.cantidad === 1 ? "Sumamos a tu cuenta el movimiento que tenías en este navegador" : `Sumamos a tu cuenta los ${subidos.cantidad} movimientos que tenías en este navegador`);
  }, [subidos, toast]);

  /** La solapa queda en la dirección: al volver de la ficha de un activo se ve la misma. */
  const irA = (v: Ver) => {
    setVer(v);
    window.history.replaceState(null, "", v === "tenes" ? window.location.pathname : `?ver=${v}`);
  };
  const abrirCarga = (p: PasoCarga, activo?: Activo) => {
    setElegido(null);
    setDeActivo(activo);
    setPaso(p);
  };

  const panel = (
    <CargarCartera
      paso={paso}
      onPaso={(p) => {
        setPaso(p);
        if (p === "elegir") setDeActivo(undefined);
      }}
      activo={deActivo}
      precios={precios}
      datos={datos}
      estado={estado}
      conCuenta={conCuenta}
      repo={repo}
      onGuardar={async (a, m) => {
        await guardar(a, m);
        setPaso(null);
        toast("Movimiento guardado");
      }}
      alTerminar={async (mensaje, via) => {
        await recargar();
        toast(mensaje);
        // Lo que se acaba de cargar, a la vista: la foto trae lo que tenés; el archivo, los movimientos.
        irA(via === "archivo" ? "movimientos" : "tenes");
      }}
    />
  );

  if (estado === "cargando" || forzado === "carga") return <EsqueletoCartera />;

  if (estado === "vacia" || forzado === "vacio") {
    return (
      <div className="flex flex-col gap-10">
        <section aria-labelledby="titulo-vacia" className="flex max-w-2xl flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="titulo-vacia" className="text-h2">
              Todavía no cargaste nada.
            </h2>
            <p className="text-bajada-chica">Elegí cómo cargar lo que tenés. Después ves cuánto vale todo, cuánto te costó y cuánto ganás.</p>
          </div>
          <OpcionesDeCarga onElegir={(via: Via) => abrirCarga(via)} />
        </section>
        <CuentaCartera sesion={sesion} />
        {panel}
      </div>
    );
  }

  if (estado === "error") {
    return <ErrorState titulo="No pudimos traer tu cartera de tu cuenta." detalle="Tus movimientos están guardados. Revisá la conexión y probá de nuevo en un minuto." />;
  }

  if (forzado === "error" || (errorPrecios && !analisis)) {
    return <ErrorState titulo="No pudimos traer los precios para valuar tu cartera." detalle={`Tus movimientos están guardados ${conCuenta ? "en tu cuenta" : "en este navegador"}. Probá de nuevo en un minuto.`} />;
  }

  if (!analisis || !datos || !precios) return <EsqueletoCartera />;

  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      <div className="flex flex-col gap-5">
        {estado === "demo" && (
          <div role="status" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
            <p className="text-chico text-text-2">
              <span className="font-semibold text-warn">Datos de ejemplo.</span> Es una cartera inventada, con precios reales. Cargá la tuya y se va.
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Button variante="primario" className="max-sm:flex-1" onClick={() => abrirCarga("elegir")} data-testid="abrir-cargar">
                <Plus />
                Cargar la mía
              </Button>
              <Button
                variante="fantasma"
                onClick={async () => {
                  await repo.guardarAjustes({ id: "ajustes", demoDescartada: true });
                  await recargar();
                }}
              >
                Sacar el ejemplo
              </Button>
            </div>
          </div>
        )}
        <Contenido
          datos={datos}
          precios={precios}
          analisis={analisis}
          propia={propia}
          conPro={conCuenta && tieneProGuardado()}
          unidad={unidad}
          onUnidad={setUnidad}
          ver={ver}
          onVer={irA}
          elegido={elegido}
          onElegir={setElegido}
          onCargar={abrirCarga}
          alBorrar={async (id) => {
            await repo.borrarMovimiento(id);
            // Si era el último movimiento del activo, no queda nada que mostrar en su detalle.
            if (datos.movimientos.filter((m) => m.activoId === elegido).length <= 1) setElegido(null);
            await recargar();
            toast("Movimiento borrado");
          }}
        />
      </div>

      <footer className="flex flex-col gap-6 border-t border-border pt-8">
        <CuentaCartera sesion={sesion} />
        <p className="max-w-3xl text-micro">
          Los precios son de cierre o con demora, y el dólar es el MEP. Las letras sin precio histórico se valúan a la tasa de compra. No es asesoramiento financiero: es una foto de tu cartera, con la cuenta a la vista.
        </p>
      </footer>
      {panel}
    </div>
  );
}

function Contenido({
  datos,
  precios,
  analisis,
  propia,
  conPro,
  unidad,
  onUnidad,
  ver,
  onVer,
  elegido,
  onElegir,
  onCargar,
  alBorrar,
}: {
  datos: DatosCartera;
  precios: PreciosCartera;
  analisis: AnalisisCartera;
  propia: boolean;
  conPro: boolean;
  unidad: Unidad;
  onUnidad: (u: Unidad) => void;
  ver: Ver;
  onVer: (v: Ver) => void;
  elegido: string | null;
  onElegir: (activoId: string | null) => void;
  onCargar: (paso: PasoCarga, activo?: Activo) => void;
  alBorrar: (id: string) => Promise<void>;
}) {
  const resultado = useMemo(() => resultadoCartera(analisis.posiciones, datos.movimientos, datos.activos, unidad, precios.mep, analisis.mep), [analisis, datos, unidad, precios]);
  const filas = useFilas(datos, precios, analisis, unidad);
  const ideas = useMemo(
    () => ideasDeCartera({ activos: datos.activos, movimientos: datos.movimientos, analisis, precios, feriados: NO_HABILES_RESPALDO.sinLiquidacion, objetivoPesos: datos.ajustes?.objetivoPesos }),
    [analisis, precios, datos],
  );
  const resumenes = useMemo(
    () => ({
      comisiones: comisionesPagadas(datos.movimientos, datos.activos, TARIFARIOS_BROKERS, analisis.hoy),
      cobros: cobros(datos.movimientos, datos.activos, analisis.hoy, analisis.mep),
      noticias: idsParaNoticias(analisis.posiciones),
    }),
    [analisis, datos],
  );

  // Con todo en un solo tipo y una sola moneda, "100 %" no dice nada.
  const repartida = analisis.distribucion.porTipo.length > 1 || analisis.distribucion.porMoneda.length > 1;

  const activo = elegido ? (datos.activos.find((a) => a.id === elegido) ?? null) : null;
  const posicion = analisis.posiciones.find((p) => p.activoId === elegido) ?? null;

  return (
    <>
      <Resumen a={analisis} resultado={resultado} unidad={unidad} onUnidad={onUnidad} grafico={analisis.serie.length > 2 ? <GraficoCartera datos={datos} precios={precios} analisis={analisis} resultado={resultado} unidad={unidad} /> : undefined} />

      <div className="flex flex-col gap-4 sm:flex-row-reverse sm:items-center lg:mt-3">
        {propia && (
          <div className="flex items-center gap-1">
            <Button variante="primario" className="max-sm:flex-1" onClick={() => onCargar("elegir")} data-testid="abrir-cargar">
              <Plus />
              Cargar
            </Button>
            <MenuOpciones
              etiqueta="Más opciones"
              opciones={[
                { etiqueta: "Bajar los movimientos", icono: <Download strokeWidth={1.75} />, onClick: () => bajarCopia(datos, "csv") },
                { etiqueta: "Bajar una copia completa", icono: <FileJson strokeWidth={1.75} />, onClick: () => bajarCopia(datos, "json") },
              ]}
            />
          </div>
        )}
        <SegmentedControl
          etiqueta="Qué ver"
          estilo="linea"
          valor={ver}
          onChange={onVer}
          className="max-sm:flex max-sm:w-full max-sm:*:flex-1 max-sm:*:px-1 sm:mr-auto sm:-ml-3 [&_button]:text-[15px]"
          opciones={[
            { valor: "tenes", etiqueta: "Lo que tenés" },
            { valor: "movimientos", etiqueta: "Movimientos" },
            { valor: "resultado", etiqueta: "Cómo te fue" },
          ]}
        />
      </div>

      {ver === "tenes" && (
        <div className="flex flex-col gap-14 lg:gap-16">
          <div className={cn("grid gap-12 xl:gap-16", repartida && "xl:grid-cols-[minmax(0,1fr)_320px]")}>
            <div className="flex min-w-0 flex-col gap-3">
              <LoQueTenes posiciones={analisis.posiciones} resultado={resultado} unidad={unidad} onElegir={onElegir} />
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-text-2">
                <p className="text-chico">Tocá un activo para ver cada compra y cuánto pagaste.</p>
                {propia && <EstadoDiscreto estado="delayed" asOf={precios.asOf} />}
              </div>
              {analisis.sinPrecio.length > 0 && <p className="text-chico text-text-2">Hoy no tenemos el precio de {analisis.sinPrecio.join(", ")}: en el total cuentan por lo que te costaron.</p>}
            </div>
            {repartida && <Reparto a={analisis} unidad={unidad} />}
          </div>
          <Ideas ideas={ideas} pie={PRO_ACTIVO ? <IdeasPorMail recibe={conPro} /> : undefined} />
          {resumenes.noticias.length > 0 && <NoticiasCartera ids={resumenes.noticias} />}
        </div>
      )}

      {ver === "movimientos" && (
        <div className="flex flex-col gap-14 lg:gap-16">
          <Movimientos filas={filas} unidad={unidad} onElegir={onElegir} alSubirArchivo={propia ? () => onCargar("archivo") : undefined} />
          <div className={cn("grid gap-14 lg:gap-16", resumenes.comisiones && "lg:grid-cols-2")}>
            {resumenes.comisiones && <ComisionesCartera resumen={resumenes.comisiones} />}
            <CobrosCartera resumen={resumenes.cobros} />
          </div>
        </div>
      )}

      {ver === "resultado" && <ComoTeFue datos={datos} precios={precios} analisis={analisis} unidad={unidad} />}

      <DetalleActivo
        activo={activo}
        posicion={posicion}
        resultado={posicion ? (resultado.porActivo.get(posicion.activoId) ?? null) : null}
        peso={posicion && analisis.totalArs > 0 ? posicion.valorArs.toNumber() / analisis.totalArs : 0}
        filas={filas.filter((f) => f.activo.id === elegido)}
        unidad={unidad}
        onCerrar={() => onElegir(null)}
        onBorrar={propia ? alBorrar : undefined}
        onCargar={propia && activo ? () => onCargar("mano", activo) : undefined}
        alSubirArchivo={propia ? () => onCargar("archivo") : undefined}
      />
    </>
  );
}

/** Los rangos más cortos que la historia de la cartera, y toda la historia. La serie es semanal: menos de un mes no dibuja nada. */
function rangosDe(serie: AnalisisCartera["serie"]): Rango[] {
  const dias = (Date.parse(serie.at(-1)!.fecha) - Date.parse(serie[0]!.fecha)) / 86_400_000;
  const cortos = [["1M", 31], ["3M", 92], ["1A", 366], ["5A", 1827]] as const;
  return [...cortos.filter(([, d]) => d < dias).map(([r]) => r), "Max"];
}

/**
 * Cuánto valió la cartera y cuánto había costado, en la moneda elegida: la distancia entre las dos líneas es lo que
 * ganás. Va en el panel de arriba, al lado del total.
 */
function GraficoCartera({ datos, precios, analisis, resultado, unidad }: { datos: DatosCartera; precios: PreciosCartera; analisis: AnalisisCartera; resultado: ResultadoCartera; unidad: Unidad }) {
  const { oculto } = useSaldos();
  const dolares = unidad === "USD";
  const costo = useMemo(
    () => costoEnElTiempo(analisis.serie.map((p) => p.fecha), resultado, datos.movimientos, datos.activos, unidad, precios.mep),
    [analisis, resultado, datos, unidad, precios],
  );
  const referencia = useMemo(() => (costo ? { serie: costo, etiqueta: "Lo que te costó" } : undefined), [costo]);
  return (
    <section aria-label="Gráfico de tu cartera">
      <PriceChart
        // Con los saldos ocultos, el eje y el cursor dicen "$ ••••": se ve la forma, no las cifras.
        key={`${unidad}-${oculto}`}
        integrado
        titulo={referencia ? "Cuánto valió" : "Cuánto valió, con lo que fuiste sumando"}
        referencia={referencia}
        serie={analisis.serie.map((p) => [p.fecha, dolares ? p.usd : p.ars] as [string, number])}
        rangoInicial="Max"
        rangosVisibles={rangosDe(analisis.serie)}
        moneda={dolares ? "US$" : "$"}
        decimales={dolares ? 2 : 0}
        formato={oculto ? () => `${dolares ? "US$" : "$"}\u00a0${MASCARA}` : undefined}
        // Sube también cuando sumás plata: ni verde ni rojo. Lo que ganás lo dicen las cuentas de al lado.
        tono="neutro"
        alto={200}
      />
    </section>
  );
}

/** Contra la inflación, el dólar y el plazo fijo; y cuánto rindió cada mes, sin contar aportes. */
function ComoTeFue({ datos, precios, analisis, unidad }: { datos: DatosCartera; precios: PreciosCartera; analisis: AnalisisCartera; unidad: Unidad }) {
  const [todosLosMeses, setTodosLosMeses] = useState(false);
  const [sinInflacion, setSinInflacion] = useState(false);
  const real = sinInflacion && unidad === "ARS";
  const clave = real ? "REAL" : unidad;
  const mensual = useMemo(() => rendimientoMensualCartera(datos.activos, datos.movimientos, precios, analisis.hoy), [analisis, datos, precios]);

  return (
    <div className="flex flex-col gap-14 lg:gap-16">
      <Comparacion a={analisis} />
      {analisis.serie.length > 2 && (
        <section aria-label="Rendimiento de cada mes" className="flex flex-col gap-4">
          <BarrasRendimiento
            key={`${clave}-${todosLosMeses}`}
            meses={todosLosMeses ? mensual[clave] : mensual[clave].slice(-12)}
            hoy={analisis.hoy}
            titulo={unidad === "USD" ? "Rendimiento de cada mes, en dólares MEP" : real ? "Rendimiento de cada mes, descontada la inflación" : "Rendimiento de cada mes, en pesos"}
            alto={260}
            acciones={
              mensual[clave].length > 12 ? (
                <SegmentedControl
                  etiqueta="Meses"
                  tamano="sm"
                  valor={todosLosMeses ? "todos" : "12"}
                  onChange={(v) => setTodosLosMeses(v === "todos")}
                  opciones={[
                    { valor: "12", etiqueta: "1A" },
                    { valor: "todos", etiqueta: "Máx" },
                  ]}
                />
              ) : undefined
            }
          />
          {unidad === "ARS" && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start text-[15px]">
              <input type="checkbox" checked={sinInflacion} onChange={(e) => setSinInflacion(e.target.checked)} className="size-5 accent-(--c-inverse)" />
              Descontar la inflación
            </label>
          )}
        </section>
      )}
    </div>
  );
}

function EsqueletoCartera() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Cargando tu cartera">
      <Skeleton className="h-[546px] w-full rounded-(--radius-panel) sm:h-[600px] lg:h-[410px]" />
      <Skeleton className="h-11 w-full sm:w-80" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
