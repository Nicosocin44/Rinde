"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { startTransition, Suspense, useMemo, useState } from "react";
import { DataTable, type Columna } from "@/components/ui/data-table";
import { Cifra } from "@/components/ui/cifra";
import { Delta } from "@/components/ui/delta";
import { Destello } from "@/components/ui/destello";
import { SegmentedControl } from "@/components/ui/segmented";
import { ProviderMark } from "@/components/ui/provider-mark";
import type { VariacionesPeriodo } from "@/lib/data/servicios/variaciones";
import type { Accion, Cedear, Cripto } from "@/lib/data/types";
import { numero, pesos, pesosCompacto, porcentaje } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Lo que se escribe aparece al instante; la tabla se filtra apenas puede, sin trabar el teclado en un celular lento. */
function Buscador({ inicial, onChange, placeholder }: { inicial: string; onChange: (v: string) => void; placeholder: string }) {
  const [texto, setTexto] = useState(inicial);
  const escribir = (v: string) => {
    setTexto(v);
    startTransition(() => onChange(v));
  };
  return (
    <label className="flex h-10 w-full items-center gap-2 rounded-(--radius-control) border border-border-strong bg-surface-2 px-3 focus-within:border-accent sm:max-w-xs">
      <Search className="size-4 text-text-3" />
      <span className="sr-only">Buscar</span>
      <input value={texto} onChange={(e) => escribir(e.target.value)} placeholder={placeholder} className="h-full w-full bg-transparent text-[16px] md:text-[15px] outline-none placeholder:text-text-3" />
    </label>
  );
}

/** Columnas Mes y Año (precio de hoy contra el cierre de hace 30 y 365 días), iguales en las dos tablas. */
function columnasPeriodo<T extends { ticker: string }>(variaciones: VariacionesPeriodo): Columna<T>[] {
  return [
    { id: "mes", encabezado: "Mes", alineacion: "derecha", valorOrden: (f) => variaciones[f.ticker]?.mes ?? null, celda: (f) => <Delta valor={variaciones[f.ticker]?.mes} en="tabla" className="text-chico" /> },
    { id: "anio", encabezado: "Año", alineacion: "derecha", valorOrden: (f) => variaciones[f.ticker]?.anio ?? null, celda: (f) => <Delta valor={variaciones[f.ticker]?.anio} en="tabla" className="text-chico" /> },
  ];
}

/** En el celular, Mes y Año van en una línea debajo del nombre. Sin datos, no se muestra. */
function PeriodosMovil({ v }: { v: VariacionesPeriodo[string] | undefined }) {
  if (!v || (v.mes === null && v.anio === null)) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-x-3 text-micro">
      <span className="inline-flex items-center gap-1">
        <span className="text-text-3">Mes</span>
        <Delta valor={v.mes} decimales={1} />
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="text-text-3">Año</span>
        <Delta valor={v.anio} decimales={1} />
      </span>
    </span>
  );
}

/**
 * Las tablas leen lo que se busca de la dirección (?q=), y eso solo se sabe en el navegador. Mientras tanto va la misma
 * tabla sin filtro: así los precios y los links a las fichas ya vienen en la página (Google los ve) y nada salta al cargar.
 */
export function TablaCedears({ cedears, variaciones = {} }: { cedears: Cedear[]; variaciones?: VariacionesPeriodo }) {
  return (
    <Suspense fallback={<Cedears cedears={cedears} variaciones={variaciones} busqueda="" />}>
      <CedearsConBusqueda cedears={cedears} variaciones={variaciones} />
    </Suspense>
  );
}

function CedearsConBusqueda({ cedears, variaciones }: { cedears: Cedear[]; variaciones: VariacionesPeriodo }) {
  return <Cedears cedears={cedears} variaciones={variaciones} busqueda={useSearchParams().get("q") ?? ""} />;
}

function Cedears({ cedears, variaciones, busqueda }: { cedears: Cedear[]; variaciones: VariacionesPeriodo; busqueda: string }) {
  const [q, setQ] = useState(busqueda);
  const [sector, setSector] = useState("Todos");
  const [todos, setTodos] = useState(false);
  const sectores = useMemo(() => ["Todos", ...new Set(cedears.map((c) => c.sector).filter((s): s is string => !!s))].slice(0, 9), [cedears]);
  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    return cedears.filter((c) => (sector === "Todos" || c.sector === sector) && (!t || c.ticker.toLowerCase().includes(t) || (c.nombre ?? "").toLowerCase().includes(t)));
  }, [cedears, q, sector]);
  const visibles = todos || q ? filtrados : filtrados.slice(0, 40);

  const columnas: Columna<Cedear>[] = [
    {
      id: "ticker",
      encabezado: "CEDEAR",
      valorOrden: (c) => c.ticker,
      celda: (c) => (
        <span className="flex items-center gap-3">
          <ProviderMark activo={c.ticker} sigla={c.ticker.slice(0, 2)} />
          {c.nombre ? (
            <span>
              <span className="block font-medium">{c.nombre}</span>
              <span className="block font-mono text-[12px] text-text-3">{c.ticker}</span>
            </span>
          ) : (
            <span className="font-mono text-[14px] font-medium">{c.ticker}</span>
          )}
        </span>
      ),
    },
    { id: "sector", encabezado: "Sector", solo: "desktop", celda: (c) => <span className="text-chico text-text-2">{c.sector ?? "—"}</span> },
    { id: "ars", encabezado: "Precio $", alineacion: "derecha", valorOrden: (c) => c.precioArs, celda: (c) => <Destello valor={c.precioArs}>{pesos(c.precioArs, 2)}</Destello> },
    { id: "usd", encabezado: "Precio US$", alineacion: "derecha", solo: "desktop", valorOrden: (c) => c.precioUsd, celda: (c) => <span className="text-text-2">{c.precioUsd ? numero(c.precioUsd, 2) : "—"}</span> },
    { id: "var", encabezado: "Día", alineacion: "derecha", valorOrden: (c) => c.variacion, celda: (c) => <Delta valor={c.variacion} en="tabla" className="text-chico" /> },
    ...columnasPeriodo<Cedear>(variaciones),
    { id: "mep", encabezado: "MEP implícito", alineacion: "derecha", solo: "pro", valorOrden: (c) => c.mepImplicito, celda: (c) => <span className="text-text-2">{c.mepImplicito ? pesos(c.mepImplicito, 2) : "—"}</span> },
    { id: "ccl", encabezado: "CCL implícito", alineacion: "derecha", solo: "pro-desktop", valorOrden: (c) => c.cclImplicito, celda: (c) => <span className="text-text-2">{c.cclImplicito ? pesos(c.cclImplicito, 2) : "—"}</span> },
    { id: "vol", encabezado: "Volumen", alineacion: "derecha", solo: "desktop", valorOrden: (c) => c.volumenArs, celda: (c) => <span className="text-chico text-text-3">{c.volumenArs > 0 ? pesosCompacto(c.volumenArs) : "—"}</span> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Buscador inicial={busqueda} onChange={setQ} placeholder="Buscá Apple, NVDA, MELI…" />
        <div className="carril -mx-4 overflow-x-auto px-1">
          <SegmentedControl etiqueta="Sector" estilo="linea" valor={sector} onChange={setSector} opciones={sectores.map((s) => ({ valor: s, etiqueta: s }))} />
        </div>
      </div>
      <DataTable
        etiqueta="CEDEARs"
        filas={visibles}
        columnas={columnas}
        clave={(c) => c.ticker}
        enlace={(c) => `/activo/${encodeURIComponent(c.ticker)}`}
        ordenPorDefecto={{ columna: "vol", direccion: "desc" }}
        filaMovil={(c) => (
          <span className="flex items-start gap-3">
            <ProviderMark activo={c.ticker} sigla={c.ticker.slice(0, 2)} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{c.nombre ?? c.ticker}</span>
                  <span className="block font-mono text-[12px] text-text-3">{c.ticker}</span>
                </span>
                <span className="text-right">
                  <span className="tabular block text-[15px] font-medium"><Destello valor={c.precioArs}>{pesos(c.precioArs, 2)}</Destello></span>
                  <Delta valor={c.variacion} className="text-micro" />
                </span>
              </span>
              <PeriodosMovil v={variaciones[c.ticker]} />
            </span>
          </span>
        )}
      />
      {!todos && !q && filtrados.length > 40 && (
        <button type="button" onClick={() => setTodos(true)} className="self-start text-chico font-medium text-accent hover:underline">
          Ver los {filtrados.length} CEDEARs con operaciones hoy
        </button>
      )}
    </div>
  );
}

/** Igual que la de CEDEARs: la tabla sin filtro viene en la página. */
export function TablaAcciones({ acciones, variaciones = {} }: { acciones: Accion[]; variaciones?: VariacionesPeriodo }) {
  return (
    <Suspense fallback={<Acciones acciones={acciones} variaciones={variaciones} busqueda="" />}>
      <AccionesConBusqueda acciones={acciones} variaciones={variaciones} />
    </Suspense>
  );
}

function AccionesConBusqueda({ acciones, variaciones }: { acciones: Accion[]; variaciones: VariacionesPeriodo }) {
  return <Acciones acciones={acciones} variaciones={variaciones} busqueda={useSearchParams().get("q") ?? ""} />;
}

function Acciones({ acciones, variaciones, busqueda }: { acciones: Accion[]; variaciones: VariacionesPeriodo; busqueda: string }) {
  const [panel, setPanel] = useState<"líder" | "general">("líder");
  const [q, setQ] = useState(busqueda);
  const filas = acciones.filter((a) => a.panel === panel && (!q || a.ticker.toLowerCase().includes(q.toLowerCase()) || (a.nombre ?? "").toLowerCase().includes(q.toLowerCase())));
  const columnas: Columna<Accion>[] = [
    {
      id: "ticker",
      encabezado: "Acción",
      valorOrden: (a) => a.ticker,
      celda: (a) => (
        <span className="flex items-center gap-3">
          <ProviderMark activo={a.ticker} sigla={a.ticker.slice(0, 2)} />
          <span>
            <span className="block font-medium">{a.nombre ?? a.ticker}</span>
            <span className="block font-mono text-[12px] text-text-3">{a.ticker}</span>
          </span>
        </span>
      ),
    },
    { id: "precio", encabezado: "Precio", alineacion: "derecha", valorOrden: (a) => a.precio, celda: (a) => <Destello valor={a.precio}>{pesos(a.precio, 2)}</Destello> },
    { id: "var", encabezado: "Día", alineacion: "derecha", valorOrden: (a) => a.variacion, celda: (a) => <Delta valor={a.variacion} en="tabla" className="text-chico" /> },
    ...columnasPeriodo<Accion>(variaciones),
    { id: "vol", encabezado: "Volumen", alineacion: "derecha", solo: "desktop", valorOrden: (a) => a.volumen, celda: (a) => <span className="text-chico text-text-3">{a.volumen > 0 ? pesosCompacto(a.volumen) : "—"}</span> },
  ];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          etiqueta="Panel"
          valor={panel}
          onChange={setPanel}
          opciones={[
            { valor: "líder", etiqueta: "Panel líder" },
            { valor: "general", etiqueta: "Panel general" },
          ]}
        />
        <Buscador inicial={busqueda} onChange={setQ} placeholder="Buscá GGAL, YPF…" />
      </div>
      <DataTable
        etiqueta="Acciones argentinas"
        filas={filas}
        columnas={columnas}
        clave={(a) => a.ticker}
        enlace={(a) => `/activo/${encodeURIComponent(a.ticker)}`}
        ordenPorDefecto={{ columna: "vol", direccion: "desc" }}
        filaMovil={(a) => (
          <span className="flex items-start gap-3">
            <ProviderMark activo={a.ticker} sigla={a.ticker.slice(0, 2)} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{a.nombre ?? a.ticker}</span>
                  <span className="block font-mono text-[12px] text-text-3">{a.ticker}</span>
                </span>
                <span className="text-right">
                  <span className="tabular block text-[15px] font-medium"><Destello valor={a.precio}>{pesos(a.precio, 2)}</Destello></span>
                  <Delta valor={a.variacion} className="text-micro" />
                </span>
              </span>
              <PeriodosMovil v={variaciones[a.ticker]} />
            </span>
          </span>
        )}
      />
    </div>
  );
}

export function VistaCripto({ criptos }: { criptos: Cripto[] }) {
  const [elegida, setSel] = useState<Cripto["simbolo"]>("BTC");
  const sel = criptos.some((x) => x.simbolo === elegida) ? elegida : criptos[0]?.simbolo;
  if (!sel) return null;
  return (
    <div className="flex flex-col gap-10">
      <ul className="grid grid-cols-2 border-y border-border lg:grid-cols-4">
        {criptos.map((x, i) => (
          <li key={x.simbolo} className={cn("border-border", i % 2 === 1 && "border-l", i >= 2 && "border-t lg:border-t-0", i > 0 && "lg:border-l")}>
            <button type="button" aria-pressed={sel === x.simbolo} onClick={() => setSel(x.simbolo)} className={cn("presionable flex w-full flex-col gap-2 px-4 py-5 text-left transition-colors lg:px-6", sel === x.simbolo && "bg-surface-2/60")}>
              <span className="flex items-center gap-2 text-label">
                <ProviderMark activo={x.simbolo} sigla={x.simbolo.slice(0, 2)} tamano={28} />
                {x.nombre}
              </span>
              <Destello valor={x.precioUsd && x.precioUsd > 2 ? x.precioUsd : x.precioArs} className="self-start">
                {x.precioUsd && x.precioUsd > 2 ? <Cifra valor={x.precioUsd} moneda="US$" decimales={0} animado className="text-cifra max-sm:text-[26px]" /> : <Cifra valor={x.precioArs} decimales={2} animado className="text-cifra max-sm:text-[26px]" />}
              </Destello>
              <span className="tabular text-chico text-text-2">{x.precioUsd && x.precioUsd > 2 ? pesos(x.precioArs) : "promedio entre exchanges"}</span>
            </button>
          </li>
        ))}
      </ul>
      {/* Las cuatro vienen en la página y se ve la elegida: así cada ficha tiene su link y Google lee los precios de todas. */}
      {criptos.map((c) => (
        <DondeComprarCripto key={c.simbolo} c={c} visible={c.simbolo === sel} />
      ))}
    </div>
  );
}

function DondeComprarCripto({ c, visible }: { c: Cripto; visible: boolean }) {
  return (
    <section hidden={!visible} className={visible ? "flex flex-col gap-4" : undefined}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-h3">
          Dónde comprar {c.nombre} con pesos
        </h2>
        <Link href={`/activo/${c.simbolo}`} className="text-chico font-medium text-accent hover:underline">
          Ver la ficha de {c.nombre}: gráfico, rendimiento y noticias
        </Link>
      </div>
      <ul className="border-t border-border">
        {c.exchanges.slice(0, 12).map((e, i) => (
          <li key={e.id} className={cn("grid grid-cols-[20px_28px_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-3 py-3 md:grid-cols-[20px_28px_minmax(0,1fr)_140px_140px_80px]", i === 0 && "bg-accent-soft")}>
            <span className={cn("tabular text-chico", i === 0 ? "font-semibold text-accent" : "text-text-3")}>{i + 1}</span>
            <ProviderMark proveedorId={e.id} />
            <span className="truncate text-[15px] font-medium">{e.nombre}</span>
            <span className="tabular text-right text-[15px] font-medium"><Destello valor={e.compras}>{pesos(e.compras, 2)}</Destello></span>
            <span className="tabular hidden text-right text-text-2 md:block">{pesos(e.vendes, 2)}</span>
            <span className="tabular hidden text-right text-chico text-text-3 md:block">{porcentaje(e.spread, 2)}</span>
          </li>
        ))}
      </ul>
      <p className="text-micro">Precio final para comprar (con comisiones) · vendés a · spread. Sin P2P.</p>
    </section>
  );
}
