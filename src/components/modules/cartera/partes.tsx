"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CifraGrande } from "@/components/ui/cifra-grande";
import { Delta } from "@/components/ui/delta";
import { ProviderMark } from "@/components/ui/provider-mark";
import { SegmentedControl } from "@/components/ui/segmented";
import { esCuenta, type Activo, type Moneda, type PosicionValuada } from "@/lib/calculos/cartera";
import type { ResultadoCartera } from "@/lib/cartera/resultado";
import type { AnalisisCartera } from "@/lib/cartera/valuacion";
import { DISCLAIMER_IDEAS, type Idea } from "@/lib/insights/reglas";
import { delta, dinero, MASCARA, mesAnio, numero, pesosCompacto, porcentaje, simboloMoneda } from "@/lib/format";
import { cn } from "@/lib/cn";
import { BotonSaldos, useSaldos } from "./saldos";

/** La moneda en la que se ve toda la cartera: el total, cada fila y las ganancias. */
export type Unidad = Moneda;

export const LogoActivo = ({ activo }: { activo: Activo }) => (
  <ProviderMark proveedorId={activo.proveedorId ?? activo.ticker ?? activo.id} activo={activo.ticker} sigla={activo.ticker?.slice(0, 2)} tamano={32} />
);

const porCien = (a: Activo) => a.tipo === "lecap" || a.tipo === "bono" || a.tipo === "on";

/** "$ 18.500 c/u" o "US$ 78,40 cada 100": el precio en la moneda en la que se opera. */
export const precioUnitario = (x: { toNumber(): number } | number, a: Activo) => `${dinero(typeof x === "number" ? x : x.toNumber(), a.moneda)} ${porCien(a) ? "cada 100" : "c/u"}`;

/** "30 unidades", "1.000 nominales", "0,01 BTC". Las cuentas no tienen cantidad: se dice cuánto pagan. */
export function cantidadLegible(cantidad: { toNumber(): number }, a: Activo, oculto = false): string {
  if (a.tipo === "efectivo_usd") return "Efectivo";
  if (esCuenta(a.tipo)) return a.tna ? `${porcentaje(a.tna, 1)} TNA` : "Saldo";
  const n = cantidad.toNumber();
  const texto = oculto ? MASCARA : numero(n, a.tipo === "cripto" ? 6 : 2, 0);
  if (porCien(a)) return `${texto} nominales`;
  if (a.tipo === "cripto") return `${texto} ${a.ticker ?? ""}`;
  return `${texto} ${!oculto && n === 1 ? "unidad" : "unidades"}`;
}

/** Un importe de la cartera: en pesos, sin centavos; en dólares, con centavos si es chico (sin ellos no dice nada). */
const decimales = (x: number, moneda: Moneda) => (moneda === "USD" && Math.abs(x) < 1000 ? 2 : 0);
export const importe = (x: number, moneda: Moneda) => dinero(x, moneda, decimales(x, moneda));
/** "+$ 84.200" o "−US$ 12,30". */
export const importeConSigno = (x: number, moneda: Moneda) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${importe(Math.abs(x), moneda)}`;

export const tono = (x: number) => (Math.abs(x) < 0.005 ? "text-text-2" : x > 0 ? "text-gain" : "text-loss");

// ───────────────────────── El resumen ─────────────────────────

/** Lo primero que se ve, suelto en la página: cuánto vale todo, cuánto te costó, cuánto ganás y cuánto cambió hoy. */
export function Resumen({ a, resultado, unidad, onUnidad, grafico }: { a: AnalisisCartera; resultado: ResultadoCartera; unidad: Unidad; onUnidad: (u: Unidad) => void; grafico?: ReactNode }) {
  const { oculto, m } = useSaldos();
  const { total, sinCosto } = resultado;
  const ganancia = total.ganancia.toNumber();
  const hoy = a.variacionDia ? a.variacionDia.monto / (unidad === "USD" ? a.mep : 1) : null;
  return (
    <section aria-label="Resumen de tu cartera" className="flex flex-col gap-5 pb-2 lg:gap-7 lg:pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center">
          <p className="text-bajada-chica">
            Tenés<span className="max-sm:hidden"> en total</span>
          </p>
          <BotonSaldos className="-my-3" />
        </div>
        <SegmentedControl
          etiqueta="Unidad"
          tamano="sm"
          valor={unidad}
          onChange={onUnidad}
          opciones={[
            { valor: "ARS", etiqueta: "Pesos" },
            { valor: "USD", etiqueta: "Dólares" },
          ]}
        />
      </div>
      {/*
        En la compu, las cuentas a la izquierda y el gráfico a la derecha. En el celular, cuánto ganás va pegado al total,
        después el gráfico y al final las otras dos cuentas: ahí la lista se abre (`contents`) y cada una toma su orden.
      */}
      <div className={cn("grid grid-cols-2 gap-x-4 gap-y-5", grafico ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-6" : "lg:grid-cols-1 lg:gap-y-7")}>
      {/* Alto fijo: al ocultar los saldos nada se corre. La máscara son puntos dibujados (con la letra salen manchas). */}
      <div className={cn("flex h-13 items-center max-lg:col-span-2 sm:h-20", !grafico && "lg:h-24")} data-testid="total-cartera">
        {oculto ? (
          <span className="flex items-center gap-2 font-display text-[36px] leading-none font-bold sm:text-[52px]">
            <span className="mr-1 text-[0.7em]">{simboloMoneda(unidad)}</span>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} aria-hidden className="size-[0.24em] rounded-full bg-current" />
            ))}
            <span className="sr-only">Saldo oculto</span>
          </span>
        ) : (
          <CifraGrande valor={unidad === "USD" ? a.totalUsd : a.totalArs} moneda={unidad} maximo={grafico ? "clamp(52px, 8vw, 80px)" : "clamp(52px, 8vw, 100px)"} className="w-full" />
        )}
      </div>
      {grafico && <div className="min-w-0 max-lg:order-2 max-lg:col-span-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">{grafico}</div>}
      <dl className={cn("max-lg:contents lg:grid", grafico ? "lg:content-end lg:*:flex-row lg:*:items-baseline lg:*:justify-between lg:*:gap-4 lg:*:border-t lg:*:border-border lg:*:py-3 lg:*:last:pb-0" : "lg:grid-cols-3 lg:gap-x-4 lg:border-t lg:border-border lg:pt-6")}>
        <Dato titulo="Te costó" valor={m(importe(total.costo.toNumber(), unidad))} className="max-lg:order-3" />
        <Dato
          titulo={ganancia < 0 ? "Perdés" : "Ganás"}
          valor={m(importeConSigno(ganancia, unidad))}
          detalle={total.variacion ? delta(total.variacion, 1) : undefined}
          clase={tono(ganancia)}
          className="max-lg:order-1 max-lg:col-span-2 max-lg:-mt-3 max-lg:flex-row max-lg:items-baseline max-lg:gap-2"
          testid="ganancia-cartera"
        />
        {hoy !== null && a.variacionDia && (
          <Dato titulo="Cambió hoy" valor={m(importeConSigno(hoy, unidad))} detalle={delta(a.variacionDia.fraccion, 2)} clase={tono(hoy)} className="max-lg:order-3" />
        )}
      </dl>
      </div>
      {sinCosto.length > 0 && (
        <p className="text-chico text-text-2">
          Lo que te costó y lo que ganás no cuentan {sinCosto.join(", ")}: no tenemos el dólar MEP del día en que {sinCosto.length === 1 ? "lo compraste" : "los compraste"}. Miralo en {unidad === "ARS" ? "dólares" : "pesos"}.
        </p>
      )}
      {unidad === "USD" && <p className="-mt-2 text-micro">Con el dólar MEP a {dinero(a.mep, "ARS", 2)}. Lo que te costó, con el MEP del día de cada compra.</p>}
    </section>
  );
}

function Dato({ titulo, valor, detalle, clase, className, testid }: { titulo: string; valor: string; detalle?: string; clase?: string; className?: string; testid?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)} data-testid={testid}>
      <dt className="text-chico text-text-2">{titulo}</dt>
      <dd className={cn("tabular flex flex-wrap items-baseline gap-x-2 font-display text-[20px] leading-6 font-bold tracking-[-0.02em] sm:text-[24px] sm:leading-7", clase)}>
        <span className="whitespace-nowrap">{valor}</span>
        {detalle && <span className="text-[15px] font-semibold whitespace-nowrap">{detalle}</span>}
      </dd>
    </div>
  );
}

// ───────────────────────── Lo que tenés ─────────────────────────

const COLUMNAS = "md:grid-cols-[32px_minmax(0,1fr)_136px_136px_128px_16px]";

/** Un bono que bajó en dólares y gana en pesos parece un error si no se dice por qué. */
const POR_EL_DOLAR = { suba: "por la suba del dólar", baja: "por la baja del dólar" } as const;

/** Cada activo en un renglón: qué es, cuánto te costó, cuánto vale y cuánto ganás. Se toca para ver sus movimientos. */
export function LoQueTenes({ posiciones, resultado, unidad, onElegir }: { posiciones: PosicionValuada[]; resultado: ResultadoCartera; unidad: Unidad; onElegir: (activoId: string) => void }) {
  const { oculto, m } = useSaldos();
  return (
    <section aria-label="Lo que tenés" className="min-w-0">
      <div aria-hidden className={cn("hidden gap-x-4 border-b border-border pb-2.5 text-label md:grid", COLUMNAS)}>
        <span className="col-span-2">Activo</span>
        <span className="text-right">Te costó</span>
        <span className="text-right">Vale hoy</span>
        <span className="text-right">Ganás</span>
        <span />
      </div>
      <ul data-testid="posiciones" className="border-t border-border md:border-t-0">
        {posiciones.map((p) => {
          const r = resultado.porActivo.get(p.activoId)!;
          const cuenta = esCuenta(p.activo.tipo);
          return (
            <li key={p.activoId}>
              <button
                type="button"
                onClick={() => onElegir(p.activoId)}
                className={cn("group presionable grid w-full grid-cols-[32px_minmax(0,1fr)_auto_16px] items-center gap-x-3 border-b border-border py-3.5 text-left md:gap-x-4 md:hover:bg-surface-2/60", COLUMNAS)}
              >
                <LogoActivo activo={p.activo} />
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-semibold">{p.activo.nombre}</span>
                  <span className="block truncate text-chico text-text-2">
                    {p.activo.ticker ? `${p.activo.ticker} · ` : ""}
                    {cantidadLegible(p.cantidad, p.activo, oculto)}
                  </span>
                </span>
                <span className="hidden min-w-0 text-right md:block">
                  <span className="tabular block truncate text-[15px]">{r.costo ? m(importe(r.costo.toNumber(), unidad)) : "—"}</span>
                  {!cuenta && <span className="tabular block truncate text-[12px] leading-4 text-text-2">{m(precioUnitario(p.costoPromedio, p.activo))}</span>}
                </span>
                <span className="min-w-0 text-right">
                  <span className="tabular block text-[16px] font-semibold whitespace-nowrap md:text-[15px]">{m(importe(r.valor.toNumber(), unidad))}</span>
                  {/* En el celular, cuánto ganás va abajo del valor. */}
                  <span className="block text-chico md:hidden">{p.sinPrecio ? <SinPrecio /> : <Delta valor={r.variacion?.toNumber() ?? null} className="font-medium" />}</span>
                  {!cuenta && p.precio && <span className="tabular hidden truncate text-[12px] leading-4 text-text-2 md:block">{m(precioUnitario(p.precio, p.activo))}</span>}
                </span>
                <span className="hidden min-w-0 text-right md:block">
                  {p.sinPrecio ? (
                    <SinPrecio />
                  ) : r.ganancia ? (
                    <>
                      <span className={cn("tabular block truncate text-[15px] font-medium", tono(r.ganancia.toNumber()))}>{m(importeConSigno(r.ganancia.toNumber(), unidad))}</span>
                      <Delta valor={r.variacion?.toNumber() ?? null} className="text-[12px] leading-4" />
                      {r.dolar && <span className="block text-[12px] leading-4 whitespace-nowrap text-text-2">{POR_EL_DOLAR[r.dolar]}</span>}
                    </>
                  ) : (
                    <span className="text-text-3">—</span>
                  )}
                </span>
                <ChevronRight aria-hidden strokeWidth={1.75} className="size-4 text-text-3" />
                {/* En el celular no entra al lado del nombre: va en su renglón, debajo del porcentaje. */}
                {r.dolar && <span className="col-span-2 col-start-2 text-right text-[12px] leading-4 text-text-2 md:hidden">{POR_EL_DOLAR[r.dolar]}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const SinPrecio = () => <span className="text-chico text-warn">Sin precio hoy</span>;

// ───────────────────────── Cómo está repartido ─────────────────────────

/** Una barra por tipo de activo (o por moneda), todas del mismo color: el largo es el dato. */
export function Reparto({ a, unidad }: { a: AnalisisCartera; unidad: Unidad }) {
  const { m } = useSaldos();
  const [vista, setVista] = useState<"tipo" | "moneda">("tipo");
  const lista = vista === "tipo" ? a.distribucion.porTipo : a.distribucion.porMoneda;
  return (
    <section aria-labelledby="titulo-reparto" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h2 id="titulo-reparto" className="text-h3">
          Cómo está repartido
        </h2>
        <SegmentedControl
          etiqueta="Ver el reparto por"
          tamano="sm"
          valor={vista}
          onChange={setVista}
          opciones={[
            { valor: "tipo", etiqueta: "Tipo" },
            { valor: "moneda", etiqueta: "Moneda" },
          ]}
        />
      </div>
      <ul className="flex flex-col gap-4">
        {lista.map((x) => (
          <li key={x.clave} className="flex flex-col gap-2">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-[15px] font-medium">{x.etiqueta}</span>
              <span className="flex shrink-0 items-baseline gap-3">
                <span className="tabular text-chico text-text-2">{m(pesosCompacto(unidad === "USD" ? x.valor / a.mep : x.valor, simboloMoneda(unidad)))}</span>
                <span className="tabular w-10 text-right text-[15px] font-semibold">{porcentaje(x.fraccion, 0)}</span>
              </span>
            </span>
            <span aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-2">
              <span className="block h-full rounded-full bg-inverse" style={{ width: `${Math.max(1, x.fraccion * 100)}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ───────────────────────── Ideas ─────────────────────────

/** `pie`: cómo recibirlas por mail (Rinde Pro). */
export function Ideas({ ideas, pie }: { ideas: Idea[]; pie?: ReactNode }) {
  const { m } = useSaldos();
  if (ideas.length === 0) return null;
  return (
    <section aria-labelledby="titulo-ideas" className="flex flex-col gap-4">
      <h2 id="titulo-ideas" className="text-h3">
        Ideas
      </h2>
      <ul className="border-t border-border">
        {ideas.map((i) => (
          <li key={i.id} className="flex flex-col gap-1 border-b border-border py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <div className="flex max-w-3xl flex-col gap-1">
              <p className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-pretty">{m(i.titulo)}</p>
              <p className="text-chico text-text-2 text-pretty">{m(i.cuenta)}</p>
            </div>
            {i.enlace && (
              <Link href={i.enlace.href} className="inline-flex min-h-11 shrink-0 items-center self-start text-chico font-medium text-accent hover:underline lg:self-center">
                {i.enlace.etiqueta}
              </Link>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        {pie}
        <p className="text-micro">{DISCLAIMER_IDEAS}</p>
      </div>
    </section>
  );
}

// ───────────────────────── Cómo te fue ─────────────────────────

/** "¿Le ganaste a la inflación?" y la comparación contra IPC, MEP y plazo fijo. */
export function Comparacion({ a }: { a: AnalisisCartera }) {
  const twr = a.rendimiento.ars?.twr?.toNumber() ?? null;
  const xirr = a.rendimiento.ars?.xirr?.toNumber() ?? null;
  const { ipc, mep, plazoFijo } = a.benchmarks;
  const dias = a.inicio ? (Date.parse(a.hoy) - Date.parse(a.inicio)) / 86_400_000 : 0;
  const meses = Math.max(1, Math.round(dias / 30.44));
  // Con menos de un mes, la respuesta es ruido (y la inflación de esos días todavía no salió).
  const real = dias >= 28 && twr !== null && ipc !== null ? (1 + twr) / (1 + ipc) - 1 : null;
  const filas = [
    { k: "Tu cartera", v: twr, destacado: true },
    { k: "Inflación", v: ipc },
    { k: "Dólar MEP", v: mep },
    { k: "Plazo fijo", v: plazoFijo },
  ].filter((f) => f.v !== null) as { k: string; v: number; destacado?: boolean }[];
  const max = Math.max(...filas.map((f) => Math.abs(f.v)), 0.0001);

  return (
    <section aria-labelledby="titulo-inflacion" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16">
      <div className="flex flex-col gap-3">
        <h2 id="titulo-inflacion" className="text-bajada-chica">
          ¿Le ganaste a la inflación?
        </h2>
        {real !== null ? (
          <>
            <p className="text-h2">{real >= 0 ? "Sí: ganaste" : "No: perdiste"} {porcentaje(Math.abs(real), 1)} de poder de compra.</p>
            <p className="text-bajada-chica">
              En {meses} {meses === 1 ? "mes" : "meses"} los precios subieron {porcentaje(ipc!, 1)} y tu cartera rindió {real >= 0 ? "más" : "menos"}.
            </p>
            {/* Otro porcentaje de rendimiento, medido distinto: en Simple solo confunde. */}
            {xirr !== null && <p className="solo-pro text-chico text-text-2">Contando el día en que pusiste cada peso, tu plata rindió {porcentaje(xirr, 1)} anual (TIR).</p>}
          </>
        ) : (
          <p className="text-bajada-chica">Cuando tu cartera tenga un mes, te lo decimos acá.</p>
        )}
      </div>
      <div className="flex flex-col gap-4 self-end">
        <ul className="flex flex-col gap-4">
          {filas.map((f) => (
            <li key={f.k} className="grid grid-cols-[88px_minmax(0,1fr)_64px] items-center gap-3 sm:grid-cols-[120px_minmax(0,1fr)_72px] sm:gap-4">
              <span className={cn("text-[15px]", f.destacado ? "font-semibold text-text" : "text-text-2")}>{f.k}</span>
              <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                <span className={cn("block h-full origin-left rounded-full", f.destacado ? "bg-inverse" : "bg-text-3/45")} style={{ width: `${Math.max(2, (Math.abs(f.v) / max) * 100)}%` }} />
              </span>
              <span className={cn("tabular text-right text-[15px]", f.destacado ? "font-semibold" : "text-text-2")}>{porcentaje(f.v, 1)}</span>
            </li>
          ))}
        </ul>
        <p className="text-micro">
          Desde {a.inicio ? mesAnio(a.inicio) : "—"}. Mide cuánto rindió sin contar la plata que fuiste sumando: por eso no da lo mismo que «Ganás», arriba.
        </p>
      </div>
    </section>
  );
}
