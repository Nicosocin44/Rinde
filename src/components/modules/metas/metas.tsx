"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Skeleton } from "@/components/ui/estados";
import { LeerParametro } from "@/components/ui/leer-parametro";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { construirIndice, evaluarMeta, hoyAR, nivelEnFecha, sumarMeses, type ContextoMeta, type InstrumentoMeta, type Meta } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import type { PuntoSerie } from "@/lib/data/types";
import { alCambiarMetas, borrarMeta, guardarMeta, listarMetas } from "@/lib/metas/almacen";
import { mensajeDeAporte } from "@/lib/metas/estado";
import { SIN_INVERTIR, type AlternativaUI, type OpcionInstrumento } from "@/lib/metas/instrumentos";
import type { OrdenMetas } from "@/lib/metas/orden";
import type { ReferenciaMeta } from "@/lib/metas/supuestos";
import { CrearMeta } from "./crear";
import { DetalleMeta } from "./detalle";
import { FormMovimiento, FormValores, HojaNuevaMeta, HojaPlan } from "./formularios";
import { ListaMetas } from "./lista";
import type { DatosDeHoy } from "./tipos";

type Props = {
  referencia: ReferenciaMeta;
  inflacionMensual: number | null;
  /** IPC mensual (fracción) de los últimos meses, para el rendimiento real. */
  ipc: PuntoSerie[];
  /** Dólar MEP de hoy (venta), para mostrar equivalencias. */
  mep: number | null;
  opciones: OpcionInstrumento[];
  /** La mejor opción de cada tipo, para comparar dónde poner lo de cada mes. */
  alternativas: AlternativaUI[];
};

/** Lo que dice la dirección (?meta=…) cuando se está creando una, en vez del id de una meta. */
const CREAR = "crear";
const CLAVE_ORDEN = "rinde:orden-metas";

function ordenGuardado(): OrdenMetas {
  try {
    const o = localStorage.getItem(CLAVE_ORDEN);
    return o === "avance" || o === "porMes" ? o : "fecha";
  } catch {
    return "fecha";
  }
}

/**
 * Cambia de pantalla transformando la tarjeta de la lista en la del detalle (View Transitions). Sin soporte, o con
 * movimiento reducido, cambia directo.
 */
function conTransicion(aplicar: () => void, alTerminar: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    flushSync(aplicar);
    alTerminar();
    return;
  }
  doc.startViewTransition(() => flushSync(aplicar)).finished.finally(alTerminar);
}

/**
 * Meta de ejemplo para quien todavía no armó ninguna: un viaje de $ 3 M en un año, con cuatro aportes mensuales (el último hoy) en la
 * mejor opción sin plazo de hoy. Los montos son de ejemplo; las tasas, la inflación y el dólar son los reales de hoy.
 */
function metaDeEjemplo(hoy: string, referencia: ReferenciaMeta, alternativas: AlternativaUI[]): Meta {
  // La misma opción que usa el plan (la mejor sin plazo con tope de al menos $ 1 M), para que todo cierre.
  const deLaLista = referencia ? alternativas.find((a) => a.nombre === referencia.nombre) : undefined;
  const instrumento: InstrumentoMeta = referencia
    ? { id: deLaLista?.id ?? "ejemplo", nombre: referencia.nombre, tipo: deLaLista?.tipo ?? "fci", tea: referencia.tea }
    : SIN_INVERTIR;
  const creada = sumarMeses(hoy, -3);
  return {
    id: "ejemplo",
    nombre: "Viaje a Bariloche",
    moneda: "ARS",
    objetivo: 3_000_000,
    fechaObjetivo: sumarMeses(hoy, 9),
    aporteMensual: 270_000,
    teaManual: null,
    creada,
    aportes: [0, 1, 2, 3].map((i) => ({ id: `ejemplo-${i}`, fecha: sumarMeses(creada, i), monto: 250_000, instrumento })),
    ajustes: [],
  };
}

/**
 * Metas de ahorro. Tres pantallas en la misma página, porque las metas viven en el navegador de cada uno: la lista, cada
 * meta (?meta=id) y crear una. Atrás y adelante del navegador funcionan.
 */
export function Metas({ referencia, inflacionMensual, ipc, mep, opciones, alternativas }: Props) {
  const toast = useToast();
  const [metas, setMetas] = useState<Meta[] | null>(null);
  // La fecha solo se usa después de leer las metas del navegador (nunca en el HTML del servidor).
  const [hoy] = useState(() => hoyAR());
  const [vista, setVista] = useState<string | null>(null);
  const [compartida, setCompartida] = useState<string | null>(null);
  const [celebra, setCelebra] = useState<string | null>(null);
  const [orden, setOrden] = useState<OrdenMetas>(ordenGuardado);
  const [hoja, setHoja] = useState<"movimiento" | "valores" | "plan" | "nueva" | null>(null);
  /** Las hojas de una meta arrancan de cero en cada apertura. */
  const [apertura, setApertura] = useState(0);
  /** La de meta nueva, no: si se cerró sin guardar, lo escrito sigue ahí. */
  const [borrador, setBorrador] = useState({ n: 0, nombre: "" });
  const guardada = useRef(false);
  /** true si a esta pantalla se llegó desde la lista: volver es "atrás", y la lista queda donde estaba. */
  const desdeLista = useRef(false);

  useEffect(() => {
    let vivo = true;
    const leer = () => listarMetas().then((m) => vivo && setMetas(m));
    void leer();
    const desuscribir = alCambiarMetas(() => void leer());
    return () => {
      vivo = false;
      desuscribir();
    };
  }, []);

  const contexto: ContextoMeta = useMemo(() => ({ teaReferencia: referencia?.tea ?? 0, inflacionMensual: inflacionMensual ?? 0 }), [referencia, inflacionMensual]);
  // Índice de precios con el IPC publicado; después del último dato se proyecta con la inflación esperada del REM.
  const nivel = useMemo(() => {
    if (ipc.length === 0) return null;
    const indice = construirIndice(ipc.map((p) => ({ fecha: p.fecha, valor: p.valor * 100 })));
    const proyectada = inflacionMensual !== null ? inflacionMensual * 100 : undefined;
    return (fecha: string) => nivelEnFecha(indice, fecha, proyectada)?.toNumber() ?? null;
  }, [ipc, inflacionMensual]);
  const datos: DatosDeHoy = { hoy, contexto, referencia, mep, nivel, alternativas };

  /** Va a una meta, a crear, o (null) vuelve a la lista. `tarjeta` es la que se transforma en el camino. */
  const ir = useCallback((destino: string | null, tarjeta: string | null = null) => {
    flushSync(() => {
      setCompartida(tarjeta);
      setCelebra(null);
    });
    conTransicion(
      () => {
        setVista(destino);
        if (destino !== null) window.scrollTo({ top: 0, behavior: "instant" });
      },
      () => {
        setCompartida(null);
        // El foco acompaña: al título de la pantalla nueva o, al volver, a la tarjeta de donde se venía.
        const foco = destino === null && tarjeta ? document.getElementById(`meta-${tarjeta}`) : document.querySelector<HTMLElement>("#metas h1");
        foco?.focus({ preventScroll: true });
      },
    );
    if (destino !== null) {
      // De crear a la meta recién creada no se suma un paso: "atrás" vuelve a la lista, no al formulario.
      const yaAdentro = new URLSearchParams(window.location.search).has("meta");
      if (yaAdentro) window.history.replaceState(null, "", `?meta=${destino}`);
      else {
        window.history.pushState(null, "", `?meta=${destino}`);
        desdeLista.current = true;
      }
    } else if (desdeLista.current) {
      desdeLista.current = false;
      window.history.back();
    } else window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const cargando = metas === null;
  const evaluadas = (metas ?? []).map((meta) => ({ meta, estado: evaluarMeta(meta, contexto, hoy) }));
  const abierta = evaluadas.find((x) => x.meta.id === vista) ?? null;
  const vacia = metas?.length === 0;
  const creando = cargando || vacia || vista === CREAR;
  const ejemplo = vacia ? metaDeEjemplo(hoy, referencia, alternativas) : null;

  const abrir = (cual: "movimiento" | "valores" | "plan") => {
    setApertura((n) => n + 1);
    setHoja(cual);
  };
  const aMano = (nombre: string) => {
    if (guardada.current || nombre) setBorrador((b) => ({ n: b.n + 1, nombre }));
    guardada.current = false;
    setHoja("nueva");
  };
  const cerrar = (abierto: boolean) => {
    if (!abierto) setHoja(null);
  };

  return (
    <div id="metas">
      <LeerParametro nombre="meta" onValor={setVista} />

      {/* Mientras lee el navegador: la pantalla para crear (la que viene en la página) o, si ya hay metas, la forma de la lista. */}
      {creando && (
        <div className={cn(cargando && "con-metas:hidden")}>
          <CrearMeta onVolver={cargando || vacia ? undefined : () => ir(null)} onAMano={aMano} />
        </div>
      )}
      {cargando && <Esperando />}

      {ejemplo && (
        <section aria-labelledby="titulo-ejemplo" className="mt-16 border-t border-border pt-8 lg:mt-24">
          <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id="titulo-ejemplo" className="text-h3">
              Así se ve una meta
            </h2>
            <span className="rounded-full bg-surface-2 px-3 py-1 text-chico font-medium text-text-2">Datos de ejemplo</span>
          </div>
          <DetalleMeta meta={ejemplo} estado={evaluarMeta(ejemplo, contexto, hoy)} datos={datos} />
        </section>
      )}

      {!creando && !abierta && (
        <ListaMetas
          lista={evaluadas}
          hoy={hoy}
          mep={mep}
          orden={orden}
          onOrden={(o) => {
            setOrden(o);
            try {
              localStorage.setItem(CLAVE_ORDEN, o);
            } catch {
              // Sin localStorage, el orden vale solo para esta visita.
            }
          }}
          onAbrir={(id) => ir(id, id)}
          onNueva={() => ir(CREAR)}
          compartida={compartida}
        />
      )}

      {!creando && abierta && (
        <DetalleMeta
          key={abierta.meta.id}
          meta={abierta.meta}
          estado={abierta.estado}
          datos={datos}
          celebrar={celebra === abierta.meta.id}
          acciones={{
            onVolver: () => ir(null, abierta.meta.id),
            onSumar: () => abrir("movimiento"),
            onPlan: () => abrir("plan"),
            onValores: () => abrir("valores"),
            onNueva: () => ir(CREAR),
            onBorrar: async () => {
              const m = abierta.meta;
              ir(null);
              await borrarMeta(m.id);
              toast(`Borraste “${m.nombre}”.`, { etiqueta: "Deshacer", onClick: () => void guardarMeta(m) });
            },
            onBorrarMovimiento: async (a) => {
              const m = abierta.meta;
              await guardarMeta({ ...m, aportes: m.aportes.filter((x) => x.id !== a.id) });
              toast("Movimiento borrado.", { etiqueta: "Deshacer", onClick: () => void guardarMeta(m) });
            },
          }}
        />
      )}

      <p className="mt-12 max-w-2xl text-chico text-text-3">
        Los valores son estimados con la tasa del día en que pusiste la plata, y el plan usa las tasas y la inflación esperada de hoy, que cambian todos los días. No es una promesa de rendimiento ni una
        recomendación. Tus metas se guardan solo en este navegador.{" "}
        <Link href="/metodologia#metas" className="underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-text">
          Ver la fórmula
        </Link>
      </p>

      <HojaNuevaMeta
        key={borrador.n}
        abierta={hoja === "nueva"}
        nombreInicial={borrador.nombre}
        hoy={hoy}
        contexto={contexto}
        referencia={referencia}
        opciones={opciones}
        onCerrar={() => setHoja(null)}
        onGuardar={async (m) => {
          await guardarMeta(m);
          guardada.current = true;
          setMetas(await listarMetas());
          setHoja(null);
          ir(m.id);
          toast("Listo, tu meta quedó guardada.");
        }}
      />
      {abierta && (
        <>
          <Sheet abierto={hoja === "movimiento"} onCambio={cerrar} titulo="Sumar plata" descripcion={abierta.meta.nombre}>
            <FormMovimiento
              key={apertura}
              meta={abierta.meta}
              hoy={hoy}
              opciones={opciones}
              onGuardar={async (a) => {
                const nueva = { ...abierta.meta, aportes: [...abierta.meta.aportes, a] };
                const despues = evaluarMeta(nueva, contexto, hoy);
                const llego = !abierta.estado.cumplida && despues.cumplida;
                // Antes de guardar: la tarjeta tiene que saber que se pinta de sol cuando llegue el cambio.
                if (llego) setCelebra(nueva.id);
                setHoja(null);
                await guardarMeta(nueva);
                if (!llego) toast(mensajeDeAporte(abierta.estado, despues, a.monto));
              }}
            />
          </Sheet>
          <Sheet abierto={hoja === "valores"} onCambio={cerrar} titulo="Actualizar valores" descripcion="Copiá lo que te muestra tu banco, billetera o broker. Reemplaza nuestra estimación.">
            <FormValores
              key={apertura}
              meta={abierta.meta}
              estado={abierta.estado}
              hoy={hoy}
              onGuardar={async (m) => {
                await guardarMeta(m);
                setHoja(null);
                toast("Valores actualizados.");
              }}
            />
          </Sheet>
          <HojaPlan
            key={`plan-${apertura}`}
            abierta={hoja === "plan"}
            meta={abierta.meta}
            hoy={hoy}
            contexto={contexto}
            onCerrar={() => setHoja(null)}
            onGuardar={async (m) => {
              const antes = abierta.meta;
              await guardarMeta(m);
              setHoja(null);
              toast("Plan actualizado.", { etiqueta: "Deshacer", onClick: () => void guardarMeta(antes) });
            }}
          />
        </>
      )}
    </div>
  );
}

/** La forma de la lista mientras se leen las metas. Solo se ve si el navegador ya sabe que hay (data-metas). */
function Esperando() {
  return (
    <div aria-busy className="hidden flex-col con-metas:flex">
      <Skeleton className="mt-10 h-11 w-52 lg:mt-14 lg:h-18 lg:w-96" />
      <div className="mt-8 grid gap-3 md:grid-cols-2 lg:gap-4 xl:grid-cols-3">
        {[0, 1].map((i) => (
          <div key={i} className="flex h-52 flex-col justify-between rounded-(--radius-card) border border-border p-5">
            <Skeleton className="h-6 w-44" />
            <div className="flex items-end justify-between">
              <Skeleton className="h-9 w-36" />
              <Skeleton className="size-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
