"use client";

import { ChevronDown, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { d, rendimientoReal, vencimientos, type AporteMeta, type EstadoMeta, type Meta } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { dinero, fechaCorta, porcentaje } from "@/lib/format";
import { TIPOS_INSTRUMENTO } from "@/lib/metas/instrumentos";
import { lugaresDeLaPlata, nombreDelLugar, type Lugar } from "@/lib/metas/lugares";
import type { DatosDeHoy } from "./tipos";

/** Con muchos movimientos, los primeros 12 y "Ver los N". */
const MOVIMIENTOS_VISIBLES = 12;

/** Equivalencia al MEP de hoy: pesos → dólares o dólares → pesos. Solo para mostrar. */
export function alMep(monto: number, moneda: Meta["moneda"], mep: number | null): string | null {
  if (!mep || mep <= 0 || !Number.isFinite(monto) || monto <= 0) return null;
  return moneda === "ARS" ? dinero(d(monto).div(mep).toNumber(), "USD", 0) : dinero(d(monto).mul(mep).toNumber(), "ARS", 0);
}

/** La respuesta del renglón, sin abrirlo: cuánto hay quieto o que rinde todo. */
export function respuestaPlata(estado: EstadoMeta, moneda: Meta["moneda"]): string {
  const lugares = lugaresDeLaPlata(estado.tenencias, moneda);
  if (lugares.length === 0) return "Todavía sin plata";
  const quieta = lugares.filter((l) => !l.rinde).reduce((s, l) => s.plus(l.valor), d(0)).toNumber();
  return Math.round(quieta) > 0 ? `${dinero(quieta, moneda, 0)} sin rendir` : "Toda está rindiendo";
}

const detalleLugar = (l: Lugar) => `${l.tipo !== "otro" && TIPOS_INSTRUMENTO[l.tipo] ? `${TIPOS_INSTRUMENTO[l.tipo]} · ` : ""}rinde ${porcentaje(l.tea, 1)} al año`;

/**
 * "Dónde está tu plata": la única lista. Un renglón por lugar, con lo que vale, lo que dio y si rinde; el historial queda
 * plegado abajo, en "Ver movimientos (n)".
 */
export function Plata({
  meta,
  estado: e,
  datos,
  onBorrarMovimiento,
  onValores,
}: {
  meta: Meta;
  estado: EstadoMeta;
  datos: DatosDeHoy;
  onBorrarMovimiento?: (a: AporteMeta) => void;
  onValores?: () => void;
}) {
  const { hoy, referencia, mep, nivel } = datos;
  const $ = (x: number) => dinero(x, meta.moneda, 0);
  const lugares = lugaresDeLaPlata(e.tenencias, meta.moneda);
  const venc = vencimientos(meta.aportes, hoy);
  const real = meta.moneda === "ARS" && nivel ? rendimientoReal(meta.aportes, e.saldo, hoy, nivel) : null;
  const equivale = alMep(e.saldo, meta.moneda, mep);

  // Lo que se puede decir de esa plata, cada cosa con su número a la derecha.
  const cuentas: { titulo: string; detalle: string; valor: string }[] = [
    ...venc.map((v) => ({
      titulo: `${v.vencido ? "Venció" : "Vence"} el ${fechaCorta(v.vence)}`,
      detalle: `${v.instrumento.nombre}.${v.vencido ? " Si lo renovaste, no hace falta hacer nada; si lo moviste, cargalo en “Sumar plata”." : ""}`,
      valor: $(v.monto),
    })),
    ...(e.comparacion && referencia
      ? [
          {
            titulo: "Si todo rindiera lo mejor de hoy",
            detalle: `${referencia.nombre}, la opción sin plazo que más rinde, paga ${porcentaje(e.comparacion.teaReferencia, 1)} al año. Es una comparación, no una recomendación.`,
            valor: `+${$(e.comparacion.extraPorMes)}/mes`,
          },
        ]
      : []),
    ...(real && Math.round(real.aportadoHoy) !== Math.round(e.aportado)
      ? [
          {
            titulo: real.gananciaReal >= 0 ? "Contra la inflación, vas ganando" : "Contra la inflación, vas perdiendo",
            detalle: `Lo que pusiste equivale hoy a ${$(real.aportadoHoy)}.`,
            valor: `${real.gananciaReal >= 0 ? "+" : "−"}${$(Math.abs(real.gananciaReal))}`,
          },
        ]
      : []),
    ...(equivale ? [{ titulo: meta.moneda === "ARS" ? "Todo junto, en dólares" : "Todo junto, en pesos", detalle: "Al dólar MEP de hoy.", valor: equivale }] : []),
  ];

  if (meta.aportes.length === 0) return <p className="max-w-xl text-bajada-chica">Cuando sumes la primera plata, acá ves en qué lugar está, cuánto vale hoy y si está rindiendo.</p>;

  return (
    <div className="flex flex-col gap-5">
      {lugares.length > 1 && (
        <div aria-hidden className="flex h-3 gap-1">
          {lugares.map((l) => (
            <span key={l.id} className={cn("min-w-1.5 rounded-full", l.rinde ? "bg-accent" : "rayado border border-border-strong")} style={{ flex: `${Math.max(0.01, l.valor / e.saldo)} 1 0` }} />
          ))}
        </div>
      )}
      <ul aria-label="Dónde está tu plata" className="-mt-3 flex flex-col">
        {lugares.map((l) => (
          <li key={l.id} className="flex items-start justify-between gap-4 border-b border-border py-3.5 last:border-0">
            <div className="min-w-0">
              <p className="font-medium text-pretty break-words">{l.nombre}</p>
              {l.rinde ? <p className="text-chico text-text-2">{detalleLugar(l)}</p> : <p className="text-chico font-medium text-warn">Esta plata no está rindiendo</p>}
            </div>
            <div className="tabular shrink-0 text-right">
              <p className="font-medium">{$(l.valor)}</p>
              {Math.round(l.ganancia) !== 0 && (
                <p className={cn("text-chico", l.ganancia > 0 ? "text-gain" : "text-loss")}>
                  {l.ganancia > 0 ? "+" : "−"}
                  {$(Math.abs(l.ganancia))}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {cuentas.length > 0 && (
        <dl className="flex flex-col rounded-(--radius-card) bg-surface-2 px-4 py-1.5 sm:px-5">
          {cuentas.map((c) => (
            <div key={c.titulo} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-border py-3 last:border-0">
              <dt className="font-medium text-pretty">{c.titulo}</dt>
              <dd className="tabular text-right font-medium">{c.valor}</dd>
              <dd className="col-span-2 text-chico text-pretty text-text-2">{c.detalle}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-col items-start gap-1">
        {onValores && e.tenencias.some((t) => t.instrumento.tea > 0) && (
          <Button onClick={onValores} className="mb-2">
            Actualizar valores
          </Button>
        )}
        <Movimientos meta={meta} onBorrar={onBorrarMovimiento} />
      </div>
    </div>
  );
}

function Movimientos({ meta, onBorrar }: { meta: Meta; onBorrar?: (a: AporteMeta) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [todos, setTodos] = useState(false);
  const id = useId();
  const lista = [...meta.aportes].sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.cargado ?? "").localeCompare(a.cargado ?? ""));
  const visibles = todos ? lista : lista.slice(0, MOVIMIENTOS_VISIBLES);
  return (
    <div className="w-full">
      <button type="button" aria-expanded={abierto} aria-controls={id} onClick={() => setAbierto(!abierto)} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium">
        <span className={cn(!abierto && "underline decoration-border-strong decoration-dotted underline-offset-4")}>
          {abierto ? "Movimientos" : "Ver movimientos"} ({lista.length})
        </span>
        <ChevronDown aria-hidden className={cn("size-4 text-text-3 transition-transform duration-(--duration-base) ease-(--ease-standard)", abierto && "rotate-180")} />
      </button>
      <div id={id}>
        {abierto && (
          <>
            <ul className="flex flex-col">
              {visibles.map((a) => (
                <li key={a.id} className="flex min-h-14 items-center gap-2 border-b border-border py-1.5 last:border-0">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] leading-5 text-pretty">{nombreDelLugar(a.instrumento, meta.moneda)}</span>
                    <span className="tabular block text-chico text-text-3">{fechaCorta(a.fecha)}</span>
                  </span>
                  <span className={cn("tabular text-[15px] font-medium", a.monto < 0 && "text-text-2")}>
                    {a.monto >= 0 ? "+" : "−"}
                    {dinero(Math.abs(a.monto), meta.moneda, 0)}
                  </span>
                  {onBorrar && (
                    <IconButton onClick={() => onBorrar(a)} aria-label={`Borrar el movimiento del ${fechaCorta(a.fecha, true)}`} className="-mr-3 size-11 shrink-0">
                      <Trash2 />
                    </IconButton>
                  )}
                </li>
              ))}
            </ul>
            {lista.length > MOVIMIENTOS_VISIBLES && (
              <button type="button" onClick={() => setTodos(!todos)} className="min-h-11 text-chico font-medium text-text-2 underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-text">
                {todos ? "Ver menos" : `Ver los ${lista.length}`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
