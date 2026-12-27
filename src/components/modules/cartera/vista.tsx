"use client";

import { Download, Plus, Upload } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TARIFARIOS_BROKERS } from "@data/ar/comisiones-brokers";
import { PRO_ACTIVO } from "@/config/pro";
import { BarrasRendimiento } from "@/components/charts/barras-rendimiento";
import { PriceChart } from "@/components/charts/price-chart";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/estados";
import { EstadoDiscreto } from "@/components/ui/estado-dato";
import { SegmentedControl } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import { leerNotaTenencia } from "@/lib/cartera/brokers/balanz";
import { movimientosACsv } from "@/lib/cartera/repositorio";
import { rendimientoMensualCartera } from "@/lib/cartera/valuacion";
import { cobros, comisionesPagadas } from "@/lib/cartera/resumenes";
import type { PosicionValuada } from "@/lib/calculos";
import { ideasDeCartera } from "@/lib/insights/cartera";
import { abrirPro, tieneProGuardado } from "@/lib/pro/cliente";
import { dinero, fechaCorta, MASCARA, numero } from "@/lib/format";
import { CuentaCartera } from "./cuenta";
import { ImportarCartera } from "./importar";
import { Comparacion, Distribucion, HeroCartera, Ideas, Posiciones, type Unidad } from "./partes";
import { FormMovimiento } from "./form-movimiento";
import { CobrosCartera, ComisionesCartera, idsParaNoticias, NoticiasCartera } from "./resumenes";
import { useSaldos } from "./saldos";
import { useCartera } from "./use-cartera";

type Grafico = "linea" | "barras";

const MOV: Record<string, string> = { compra: "Compra", venta: "Venta", deposito: "Depósito", retiro: "Retiro", cupon: "Cupón", dividendo: "Dividendo", interes: "Interés" };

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

export function CarteraVista() {
  const params = useSearchParams();
  const forzado = params.get("estado");
  const { datos, estado, precios, errorPrecios, analisis, recargar, guardar, repo, sesion, subidos } = useCartera();
  const [unidad, setUnidad] = useState<Unidad>("ARS");
  const [grafico, setGrafico] = useState<Grafico>("linea");
  const [todosLosMeses, setTodosLosMeses] = useState(false);
  const [cargar, setCargar] = useState(params.get("cargar") === "1");
  const [detalle, setDetalle] = useState<PosicionValuada | null>(null);
  const [importando, setImportando] = useState(false);
  const toast = useToast();
  const { oculto, m } = useSaldos();
  const conCuenta = sesion.estado === "con";

  // Al iniciar sesión, lo que había en este navegador se suma a la cuenta.
  useEffect(() => {
    if (subidos) toast(subidos.cantidad === 1 ? "Sumamos a tu cuenta el movimiento que tenías en este navegador" : `Sumamos a tu cuenta los ${subidos.cantidad} movimientos que tenías en este navegador`);
  }, [subidos, toast]);

  const ideas = useMemo(
    () =>
      analisis && precios && datos
        ? ideasDeCartera({ activos: datos.activos, movimientos: datos.movimientos, analisis, precios, feriados: NO_HABILES_RESPALDO.sinLiquidacion, objetivoPesos: datos.ajustes?.objetivoPesos })
        : [],
    [analisis, precios, datos],
  );

  // El rendimiento de cada mes: valúa la cartera en cada fin de mes, así que se calcula recién al abrir las barras.
  const mensual = useMemo(
    () => (grafico === "barras" && analisis && datos && precios ? rendimientoMensualCartera(datos.activos, datos.movimientos, precios, analisis.hoy) : null),
    [grafico, analisis, datos, precios],
  );

  // La columna de al lado de las posiciones: comisiones, cobros y noticias.
  const resumenes = useMemo(() => {
    if (!analisis || !datos) return null;
    return {
      comisiones: comisionesPagadas(datos.movimientos, datos.activos, TARIFARIOS_BROKERS, analisis.hoy),
      cobros: cobros(datos.movimientos, datos.activos, analisis.hoy, analisis.mep),
      noticias: idsParaNoticias(analisis.posiciones),
    };
  }, [analisis, datos]);

  const exportar = async (formato: "json" | "csv") => {
    if (!datos) return;
    const contenido = formato === "json" ? JSON.stringify({ ...datos, exportado: new Date().toISOString() }, null, 2) : movimientosACsv(datos);
    const blob = new Blob([contenido], { type: formato === "json" ? "application/json" : "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cartera-${new Date().toISOString().slice(0, 10)}.${formato}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const borrar = async (id: string) => {
    await repo.borrarMovimiento(id);
    await recargar();
    setDetalle(null);
    toast("Movimiento borrado");
  };

  const empezarVacia = async () => {
    await repo.guardarAjustes({ id: "ajustes", demoDescartada: true });
    await recargar();
  };

  const acciones = (
    <div className="flex flex-wrap items-center gap-2">
      <Button variante="primario" onClick={() => setCargar(true)} data-testid="abrir-cargar">
        <Plus />
        Cargar movimiento
      </Button>
      {estado === "propia" && (
        <>
          <Button variante="fantasma" onClick={() => exportar("json")}>
            <Download />
            JSON
          </Button>
          <Button variante="fantasma" onClick={() => exportar("csv")}>
            <Download />
            CSV
          </Button>
        </>
      )}
      <Button variante="fantasma" onClick={() => setImportando(true)} data-testid="abrir-importar">
        <Upload />
        Importar
      </Button>
    </div>
  );

  const formulario = (
    <>
    <ImportarCartera
      mep={precios?.mep}
      abierto={importando}
      onCambio={setImportando}
      datos={datos}
      estado={estado}
      repo={repo}
      alTerminar={async (mensaje) => {
        await recargar();
        toast(mensaje);
      }}
    />
    <Sheet abierto={cargar} onCambio={setCargar} titulo="Cargar movimiento" descripcion={estado === "demo" ? "Al guardar, empieza tu cartera y se oculta la de ejemplo." : undefined}>
      <FormMovimiento
        precios={precios}
        conCuenta={conCuenta}
        activosExistentes={estado === "propia" ? (datos?.activos ?? []) : []}
        onGuardar={async (a, m) => {
          await guardar(a, m);
          setCargar(false);
          toast("Movimiento guardado");
        }}
      />
    </Sheet>
    </>
  );

  if (estado === "cargando" || forzado === "carga") return <EsqueletoCartera />;

  if (estado === "vacia" || forzado === "vacio") {
    return (
      <div className="flex flex-col gap-10">
        <CuentaCartera sesion={sesion} />
        <EmptyState
          titulo="Todavía no cargaste nada."
          ayuda="Cargá lo que tenés (billetera, plazo fijo, CEDEARs, bonos, cripto o dólares) y te mostramos cuánto rinde todo junto, en pesos, en dólares y contra la inflación."
          accion={acciones}
        />
        {formulario}
      </div>
    );
  }

  if (estado === "error") {
    return <ErrorState titulo="No pudimos traer tu cartera de tu cuenta." detalle="Tus movimientos están guardados. Revisá la conexión y probá de nuevo en un minuto." />;
  }

  if (forzado === "error" || (errorPrecios && !analisis)) {
    return <ErrorState titulo="No pudimos traer los precios para valuar tu cartera." detalle={`Tus movimientos están guardados ${conCuenta ? "en tu cuenta" : "en este navegador"}. Probá de nuevo en un minuto.`} />;
  }

  if (!analisis) return <EsqueletoCartera />;

  const serie = analisis.serie.map((p) => [p.fecha, unidad === "USD" ? p.usd : unidad === "REAL" ? (p.real ?? p.ars) : p.ars] as [string, number]);
  // Línea: el valor de la cartera. Barras: cuánto rindió cada mes (sin contar aportes), verde para arriba y rojo para abajo.
  const selectorGrafico = (
    <SegmentedControl
      etiqueta="Tipo de gráfico"
      tamano="sm"
      valor={grafico}
      onChange={setGrafico}
      opciones={[
        { valor: "linea", etiqueta: "Línea" },
        { valor: "barras", etiqueta: "Barras" },
      ]}
    />
  );
  const movimientos = detalle ? (datos?.movimientos ?? []).filter((m) => m.activoId === detalle.activoId).sort((a, b) => b.fecha.localeCompare(a.fecha)) : [];

  return (
    <div className="flex flex-col gap-16 lg:gap-20">
      {/* Solo si hay algo que mostrar (sin sesión): vacío, el bloque sumaba igual la separación entre bloques (80 px de aire). */}
      {sesion.estado === "sin" && (
        <div className={estado === "demo" ? "-mb-10 lg:-mb-14" : undefined}>
          <CuentaCartera sesion={sesion} />
        </div>
      )}
      {estado === "demo" && (
        <div role="status" className="-mb-6 flex flex-col gap-3 border-l-2 border-warn pl-4 sm:flex-row sm:items-center sm:justify-between lg:-mb-10">
          <div>
            <p className="font-medium text-warn">Datos de ejemplo</p>
            <p className="text-chico text-text-2">Es una cartera inventada con precios reales, para que veas cómo funciona. Cargá la tuya: se guarda solo en tu navegador.</p>
          </div>
          <Button variante="secundario" tamano="sm" onClick={empezarVacia}>
            Empezar con la mía
          </Button>
        </div>
      )}

      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <HeroCartera a={analisis} unidad={unidad} />
          <SegmentedControl
            etiqueta="Unidad"
            valor={unidad}
            onChange={setUnidad}
            opciones={[
              { valor: "ARS", etiqueta: "Pesos" },
              { valor: "USD", etiqueta: "Dólares" },
              { valor: "REAL", etiqueta: "Real" },
            ]}
          />
        </div>
        {serie.length > 2 && grafico === "barras" && mensual ? (
          <BarrasRendimiento
            key={`${unidad}-${todosLosMeses}`}
            meses={todosLosMeses ? mensual[unidad] : mensual[unidad].slice(-12)}
            hoy={analisis.hoy}
            titulo={unidad === "USD" ? "Rendimiento de cada mes, en dólares MEP" : unidad === "REAL" ? "Rendimiento de cada mes, descontada la inflación" : "Rendimiento de cada mes, en pesos"}
            alto={240}
            acciones={
              <>
                {selectorGrafico}
                {mensual[unidad].length > 12 && (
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
                )}
              </>
            }
          />
        ) : serie.length > 2 ? (
          <PriceChart
            // Con los saldos ocultos, el eje, el valor y el cursor dicen "$ ••••": se ve la forma, no las cifras.
            key={`${unidad}-${oculto}`}
            formato={oculto ? () => `${unidad === "USD" ? "US$" : "$"}\u00a0${MASCARA}` : undefined}
            serie={serie}
            titulo={unidad === "USD" ? "Valor en dólares MEP" : unidad === "REAL" ? "Valor en pesos constantes" : "Valor en pesos"}
            rangoInicial="Max"
            moneda={unidad === "USD" ? "US$" : "$"}
            decimales={unidad === "USD" ? 2 : 0}
            alto={240}
            compacto
            acciones={selectorGrafico}
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {acciones}
          <div className="flex flex-col gap-1 sm:items-end">
            {precios && estado !== "demo" && <EstadoDiscreto estado="delayed" asOf={precios.asOf} />}
            {conCuenta && <CuentaCartera sesion={sesion} />}
          </div>
        </div>
      </section>

      <Comparacion a={analisis} />
      <Ideas ideas={ideas} pie={PRO_ACTIVO ? <IdeasPorMail recibe={conCuenta && tieneProGuardado()} /> : undefined} />
      {/*
        Dos columnas en la compu (izquierda: distribución, comisiones y cobros; derecha: posiciones) y abajo, a todo el
        ancho, las noticias. En el celular, una sola: las columnas se disuelven (`contents`) y `order` pone las posiciones
        justo después de la distribución.
      */}
      <div className="flex flex-col gap-16 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-16">
        <div className="contents lg:flex lg:flex-col lg:gap-16">
          <div className="order-1">
            <Distribucion a={analisis} />
          </div>
          {resumenes && (
            <>
              {resumenes.comisiones && (
                <div className="order-4">
                  <ComisionesCartera resumen={resumenes.comisiones} />
                </div>
              )}
              <div className="order-5">
                <CobrosCartera resumen={resumenes.cobros} />
              </div>
            </>
          )}
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-16">
          <div className="order-2">
            <Posiciones posiciones={analisis.posiciones} total={analisis.totalArs} onElegir={setDetalle} />
          </div>
        </div>
        {resumenes && resumenes.noticias.length > 0 && (
          <div className="order-6 lg:col-span-2">
            <NoticiasCartera ids={resumenes.noticias} />
          </div>
        )}
      </div>
      {analisis.sinPrecio.length > 0 && <p className="text-micro">Sin precio de mercado hoy: {analisis.sinPrecio.join(", ")}. Los valuamos al costo.</p>}
      <p className="text-micro">
        Valuación con precios de cierre o con demora (data912, CriptoYa, Binance) y MEP de ArgentinaDatos. Las letras sin precio histórico se valúan a la tasa de compra. No es asesoramiento financiero: es una foto de
        tu cartera con la cuenta a la vista.
      </p>

      {formulario}
      <Sheet abierto={detalle !== null} onCambio={(v) => !v && setDetalle(null)} titulo={detalle?.activo.nombre ?? ""} descripcion={detalle ? `${detalle.activo.ticker ?? ""} · ${movimientos.length} ${movimientos.length === 1 ? "movimiento" : "movimientos"}` : undefined}>
        {detalle && (
          <ul className="flex flex-col">
            {movimientos.map((mov) => (
              <li key={mov.id} className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0">
                <div className="min-w-0">
                  <p className="text-[15px] font-medium">
                    {MOV[mov.tipo]}
                    {leerNotaTenencia(mov.nota) && " al precio promedio"}
                  </p>
                  <p className="text-chico text-text-3">{fechaCorta(mov.fecha, true)}</p>
                  <NotaTenencia nota={mov.nota} />
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular whitespace-nowrap text-[15px]">
                    {["billetera", "plazo_fijo", "fci", "efectivo_usd"].includes(detalle.activo.tipo) || mov.tipo === "cupon" || mov.tipo === "dividendo"
                      ? m(dinero(Number(mov.cantidad) * Number(mov.precio), detalle.activo.moneda))
                      : `${oculto ? MASCARA : numero(Number(mov.cantidad), 6, 0)} a ${m(dinero(Number(mov.precio), detalle.activo.moneda))}`}
                  </p>
                  {estado === "propia" && (
                    <button type="button" onClick={() => borrar(mov.id)} className="text-micro hover:text-loss">
                      Borrar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  );
}

/** Una compra armada con una tenencia (el Excel de Balanz o una captura): el total al precio promedio, no una compra real. */
function NotaTenencia({ nota }: { nota: string | undefined }) {
  const t = leerNotaTenencia(nota);
  if (!t) return null;
  return (
    <p className="mt-1 text-micro text-text-3">
      De la tenencia de {t.origen} al {fechaCorta(t.fecha, true)}. Para ver cada compra,{" "}
      {t.origen === "Balanz" ? "importá el Excel «Movimientos» de Balanz desde tu primera compra." : "subí capturas de todos tus movimientos de este activo, o el archivo de tu broker."}
    </p>
  );
}

function EsqueletoCartera() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Cargando tu cartera">
      <Skeleton className="h-14 w-72" />
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-[240px] w-full rounded-(--radius-card)" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}
