"use client";

import { Check, CircleAlert, Plus } from "lucide-react";
import { useTituloCompacto } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { CifraGrande } from "@/components/ui/cifra-grande";
import { SegmentedControl } from "@/components/ui/segmented";
import { resumenMetas } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { dinero, mesAnio } from "@/lib/format";
import { comoVenis, type TonoMeta } from "@/lib/metas/estado";
import { ordenarMetas, type MetaEvaluada, type OrdenMetas } from "@/lib/metas/orden";
import { AnilloChico, IconoMeta } from "./piezas";
import { Volver } from "./volver";

const ORDENES: { valor: OrdenMetas; etiqueta: string; ariaLabel: string }[] = [
  { valor: "fecha", etiqueta: "Más cercana", ariaLabel: "La fecha más cercana primero" },
  { valor: "avance", etiqueta: "Más avanzada", ariaLabel: "La más avanzada primero" },
  { valor: "porMes", etiqueta: "Más por mes", ariaLabel: "La que pide más por mes primero" },
];

/** "Mis metas": lo que hay que poner por mes entre todas y una tarjeta por meta, para elegir cuál abrir. */
export function ListaMetas({
  lista,
  hoy,
  mep,
  orden,
  onOrden,
  onAbrir,
  onNueva,
  compartida,
}: {
  lista: MetaEvaluada[];
  hoy: string;
  mep: number | null;
  orden: OrdenMetas;
  onOrden: (o: OrdenMetas) => void;
  onAbrir: (id: string) => void;
  onNueva: () => void;
  /** La tarjeta que se está abriendo o cerrando: se transforma en la del detalle. */
  compartida: string | null;
}) {
  const ref = useTituloCompacto<HTMLHeadingElement>("Mis metas");
  return (
    <div className="flex flex-col">
      <div className="-mt-3">
        <Volver />
      </div>
      <div className="mt-2 flex items-end justify-between gap-4 lg:mt-6">
        <h1 ref={ref} tabIndex={-1} className="text-h1 outline-none">
          Mis metas
        </h1>
        <Button variante="primario" onClick={onNueva} aria-label="Nueva meta">
          <Plus /> Nueva
        </Button>
      </div>

      {lista.length > 1 && (
        <>
          <Totales lista={lista} />
          <SegmentedControl etiqueta="Ordenar las metas" ancho="lleno" opciones={ORDENES} valor={orden} onChange={onOrden} className="mt-7 max-w-md" />
        </>
      )}

      <ul className="mt-5 grid gap-3 md:grid-cols-2 lg:mt-7 lg:gap-4 xl:grid-cols-3">
        {ordenarMetas(lista, orden, mep).map((x) => (
          <li key={x.meta.id} className="flex">
            <TarjetaLista {...x} hoy={hoy} onAbrir={onAbrir} compartida={compartida === x.meta.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lo que pide todo junto y lo que ya hay. Los pesos y los dólares no se suman: van uno debajo del otro. */
function Totales({ lista }: { lista: MetaEvaluada[] }) {
  const porMoneda = resumenMetas(lista);
  const piden = porMoneda.filter((r) => Math.round(r.aporteNecesario) > 0);
  const datos = [
    { etiqueta: "Por mes, para llegar a todas", valores: piden.map((r) => dinero(r.aporteNecesario, r.moneda, 0)) },
    { etiqueta: "Ya juntaste", valores: porMoneda.filter((r) => r.saldo > 0).map((r) => dinero(r.saldo, r.moneda, 0)) },
    { etiqueta: "Te dieron tus inversiones", valores: porMoneda.filter((r) => Math.round(r.ganancia) > 0).map((r) => `+${dinero(r.ganancia, r.moneda, 0)}`) },
  ].filter((x) => x.valores.length > 0);
  return (
    <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-5 lg:mt-10 lg:gap-x-16">
      {datos.map((x) => (
        <div key={x.etiqueta} className="flex flex-col gap-1">
          <dt className="text-label">{x.etiqueta}</dt>
          {x.valores.map((v) => (
            <dd key={v} className="tabular text-h3">
              {v}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  );
}

const SENAL: Record<TonoMeta, React.ReactNode> = {
  bien: <Check aria-hidden strokeWidth={2.25} className="size-4 shrink-0 text-gain" />,
  llegaste: <Check aria-hidden strokeWidth={2.25} className="size-4 shrink-0" />,
  atencion: <CircleAlert aria-hidden strokeWidth={2} className="size-4 shrink-0 text-warn" />,
  neutro: null,
};

function TarjetaLista({ meta, estado: e, hoy, onAbrir, compartida }: MetaEvaluada & { hoy: string; onAbrir: (id: string) => void; compartida: boolean }) {
  const venis = comoVenis(meta, e, hoy);
  const porMes = e.mesesRestantes > 0 && meta.fechaObjetivo >= hoy;
  return (
    <a
      id={`meta-${meta.id}`}
      href={`?meta=${meta.id}`}
      onClick={(ev) => {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
        ev.preventDefault();
        onAbrir(meta.id);
      }}
      style={compartida ? { viewTransitionName: "meta-abierta" } : undefined}
      className={cn("presionable flex w-full min-w-0 flex-col justify-between gap-5 rounded-(--radius-card) p-5", e.cumplida ? "sobre-color bg-sol" : "border border-border bg-surface transition-colors hover:border-border-strong")}
    >
      <span className="flex items-start gap-3">
        <IconoMeta nombre={meta.nombre} className="mt-px size-6" />
        <span className="min-w-0 flex-1 font-display text-[19px] leading-6 font-bold tracking-[-0.015em] break-words">{meta.nombre}</span>
      </span>
      <span className="flex items-end justify-between gap-4">
        <span className="min-w-0 flex-1">
          {e.cumplida ? (
            <span className="block text-cifra">Llegaste.</span>
          ) : (
            <>
              <span className="block text-chico text-text-2">{porMes ? "Poné por mes" : "Te faltan"}</span>
              <CifraGrande valor={porMes ? e.aporteNecesario : e.objetivoHoy - e.saldo} moneda={meta.moneda} maximo={34} className="mt-1" />
            </>
          )}
          <span className="mt-3 flex items-center gap-1.5 text-chico font-medium">
            {SENAL[venis.tono]}
            <span className="min-w-0">{e.cumplida ? `Juntaste ${dinero(e.saldo, meta.moneda, 0)}` : e.controlPendiente && venis.tono !== "atencion" ? "¿Cuánto pusiste este mes?" : venis.corto}</span>
          </span>
          {!e.cumplida && <span className="mt-0.5 block text-chico text-text-2">Tu fecha: {mesAnio(meta.fechaObjetivo)}</span>}
        </span>
        <AnilloChico estado={e} />
      </span>
    </a>
  );
}
