"use client";

import { useId, useState } from "react";
import { NumberField } from "@/components/ui/money-input";
import type { InstrumentoMeta, Meta } from "@/lib/calculos";
import { dinero, porcentaje } from "@/lib/format";
import { aInstrumento, GRUPOS_LUGAR, type LugarConTasa } from "@/lib/metas/donde";
import { DOLARES_GUARDADOS, SIN_INVERTIR } from "@/lib/metas/instrumentos";

export const claseCampo =
  "h-11 w-full min-w-0 rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] text-text outline-none transition-colors placeholder:text-text-3 focus:border-accent focus:bg-surface";

export const quietaDe = (moneda: Meta["moneda"]) => (moneda === "ARS" ? SIN_INVERTIR : DOLARES_GUARDADOS);

/** Los lugares de hoy para un `<select>`, agrupados: billeteras, brokers, fondos y bancos, cada uno por nombre. */
export function OpcionesDeLugar({ lugares, menos = [] }: { lugares: LugarConTasa[]; /** Ids que ya están en otra parte de la lista. */ menos?: string[] }) {
  return GRUPOS_LUGAR.map(({ grupo, nombre }) => {
    const lista = lugares.filter((l) => l.grupo === grupo && !menos.includes(l.id));
    if (!lista.length) return null;
    return (
      <optgroup key={grupo} label={nombre}>
        {lista.map((l) => (
          <option key={l.id} value={l.id}>
            {l.nombre} · {porcentaje(l.tea, 1)}
          </option>
        ))}
      </optgroup>
    );
  });
}

/** Lo que hay que saber del lugar elegido: lo que rinde hoy, hasta cuánto y qué pide. */
export function detalleDelLugar(l: LugarConTasa): string {
  const tasa = `Hoy rinde ${porcentaje(l.tea, 1)} al año${l.tipo === "caucion" ? ", ya sin la comisión del broker" : ""}${l.tope ? `, hasta ${dinero(l.tope, "ARS", 0)}` : ""}.`;
  return l.condicion ? `${tasa} Condición: ${l.condicion}` : tasa;
}

/**
 * "Dónde ponés la plata": la billetera, el broker o el banco que usa la persona, con la tasa que paga hoy. Si el suyo no
 * está, "Otro lugar" pide el nombre y cuánto rinde. En dólares, dólares guardados u otro.
 */
export function ElegirLugar({
  etiqueta = "Dónde",
  moneda,
  lugares,
  usados = [],
  tituloUsados = "Lo que ya usás en esta meta",
  soloUsados = false,
  pregunta,
  valor,
  onChange,
}: {
  etiqueta?: string;
  moneda: Meta["moneda"];
  lugares: LugarConTasa[];
  /** Los que ya usa la meta: van primero. */
  usados?: InstrumentoMeta[];
  tituloUsados?: string;
  soloUsados?: boolean;
  /** Lo que dice mientras no se eligió nada. Sin esto, siempre hay algo elegido. */
  pregunta?: string;
  valor: InstrumentoMeta | null;
  onChange: (i: InstrumentoMeta | null) => void;
}) {
  const id = useId();
  const quieta = quietaDe(moneda);
  const deHoy = moneda === "ARS" ? lugares : [];
  const enLista = (i: string) => i === quieta.id || usados.some((u) => u.id === i) || deHoy.some((l) => l.id === i);
  const esOtro = valor !== null && !enLista(valor.id);
  const [otro, setOtro] = useState({ abierto: esOtro, nombre: esOtro ? valor.nombre : "", tasa: esOtro ? Math.round(valor.tea * 1000) / 10 : 0 });

  const elegir = (v: string) => {
    if (v === "otro") return cambiarOtro({});
    setOtro((o) => ({ ...o, abierto: false }));
    const hoy = deHoy.find((l) => l.id === v);
    onChange(hoy ? aInstrumento(hoy) : v === quieta.id ? quieta : (usados.find((u) => u.id === v) ?? null));
  };
  const cambiarOtro = (x: Partial<typeof otro>) => {
    const o = { ...otro, ...x, abierto: true };
    setOtro(o);
    const nombre = o.nombre.trim();
    onChange(nombre ? { id: `otro-${nombre.toLowerCase()}`, nombre, tipo: "otro", tea: o.tasa / 100 } : null);
  };

  const elegido = deHoy.find((l) => l.id === valor?.id);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-label">
          {etiqueta}
        </label>
        <select id={id} value={otro.abierto ? "otro" : (valor?.id ?? "")} onChange={(ev) => elegir(ev.target.value)} aria-describedby={elegido ? `${id}-detalle` : undefined} className={claseCampo}>
          {pregunta && <option value="">{pregunta}</option>}
          {usados.length > 0 && (
            <optgroup label={tituloUsados}>
              {usados.map((u) => {
                const hoy = deHoy.find((l) => l.id === u.id);
                return (
                  <option key={u.id} value={u.id}>
                    {hoy ? `${hoy.nombre} · ${porcentaje(hoy.tea, 1)}` : u.nombre}
                  </option>
                );
              })}
            </optgroup>
          )}
          {!soloUsados && (
            <>
              {!usados.some((u) => u.id === quieta.id) && <option value={quieta.id}>{quieta.nombre}</option>}
              <option value="otro">{moneda === "ARS" ? "Otro lugar (no está en la lista)" : "Otro lugar"}</option>
              <OpcionesDeLugar lugares={deHoy} menos={usados.map((u) => u.id)} />
            </>
          )}
        </select>
        {elegido && !otro.abierto && (
          <p id={`${id}-detalle`} className="text-chico text-text-2">
            {detalleDelLugar(elegido)}
          </p>
        )}
      </div>
      {otro.abierto && (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-otro`} className="text-label">
              Nombre
            </label>
            <input
              id={`${id}-otro`}
              value={otro.nombre}
              maxLength={50}
              onChange={(ev) => cambiarOtro({ nombre: ev.target.value })}
              placeholder={moneda === "ARS" ? "Ej.: CEDEARs en mi broker" : "Ej.: cuenta en dólares"}
              className={claseCampo}
            />
          </div>
          <NumberField etiqueta="Rinde por año" valor={otro.tasa} onChange={(tasa) => cambiarOtro({ tasa })} sufijo="% TEA" min={0} max={300} paso={1} decimales={1} />
        </div>
      )}
    </div>
  );
}
