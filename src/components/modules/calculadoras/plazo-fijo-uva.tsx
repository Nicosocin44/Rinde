"use client";

import { useState } from "react";
import { Cifra } from "@/components/ui/cifra";
import { CompartirResultado } from "@/components/ui/compartir";
import { MetricExplainer } from "@/components/ui/metric-explainer";
import { MoneyInput, NumberField } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { d, inflacionQueIguala, interesPlazoFijo, plazoFijoUva, proyectarUva, sumarDias } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { fechaCorta, numero, pesos, porcentaje } from "@/lib/format";
import { MarcoCalculadora, Resultado } from "./marco";

const PLAZOS = ["90", "180", "365"] as const;
export type PlazoUva = (typeof PLAZOS)[number];
type Punto = { fecha: string; valor: number };

/** Plazo fijo UVA contra el tradicional, con la inflación que cada uno espera y la que los empata. */
export function CalculadoraPlazoFijoUva({ hoy, ultima, inflacionEsperada, tradicionalPorPlazo }: { hoy: Punto; ultima: Punto; inflacionEsperada: number; tradicionalPorPlazo: Partial<Record<PlazoUva, number>> }) {
  const [monto, setMonto] = useState(1_000_000);
  const [dias, setDias] = useState<PlazoUva>("180");
  const [inflacion, setInflacion] = useState(Math.round(inflacionEsperada * 1000) / 10);
  const [extra, setExtra] = useState(0);
  // La tasa del tradicional cambia con el plazo, hasta que la persona escribe otra.
  const [tnaPropia, setTnaPropia] = useState<number | null>(null);

  const n = Number(dias);
  const tna = tnaPropia ?? Math.round((tradicionalPorPlazo[dias] ?? 0) * 10000) / 100;
  const vence = sumarDias(hoy.fecha, n);
  const uvaFinal = proyectarUva(ultima, vence, d(inflacion).div(100));
  const uva = plazoFijoUva(monto, hoy.valor, uvaFinal, d(extra).div(100), n);
  const comun = interesPlazoFijo(monto, d(tna).div(100), n).plus(monto);
  const iguala = inflacionQueIguala({ inicial: hoy, ultima, dias: n, tnaTradicional: d(tna).div(100), tnaExtra: d(extra).div(100) })?.toNumber() ?? null;
  const diferencia = uva.total.minus(comun).toNumber();

  return (
    <MarcoCalculadora
      ancla="plazo-fijo-uva"
      entradas={
        <>
          <MoneyInput etiqueta="Monto" valor={monto} onChange={setMonto} tamano="lg" />
          <div className="flex flex-col gap-1.5">
            <span className="text-label">Plazo</span>
            <SegmentedControl etiqueta="Plazo en días" ancho="lleno" valor={dias} onChange={setDias} opciones={PLAZOS.map((p) => ({ valor: p, etiqueta: `${p} días` }))} />
          </div>
          <NumberField etiqueta="Inflación por mes que esperás" valor={inflacion} onChange={setInflacion} sufijo="%" min={0} max={50} paso={0.1} decimales={1} />
          <NumberField etiqueta="Interés extra del UVA (TNA)" valor={extra} onChange={setExtra} sufijo="%" min={0} max={30} paso={0.25} decimales={2} />
          <NumberField etiqueta="TNA del plazo fijo común" valor={tna} onChange={setTnaPropia} sufijo="%" min={0} max={300} paso={0.25} decimales={2} />
          <p className="text-micro">
            Sugerimos la inflación que esperan los economistas que consulta el Banco Central (REM) y la mejor tasa común de hoy a ese plazo. El interés extra lo pone cada banco: preguntá cuánto te paga el tuyo.
          </p>
        </>
      }
      resultado={
        <>
          <Resultado
            etiqueta={`Con el UVA, el ${fechaCorta(vence, true)} cobrás`}
            cifra={<Cifra valor={uva.total.toNumber()} decimales={0} />}
            detalle={
              <>
                <span className="tabular font-medium text-text">{pesos(uva.ajuste.toNumber(), 0)}</span> por la inflación
                {uva.interes.gt(0) && (
                  <>
                    {" "}
                    y <span className="tabular font-medium text-text">{pesos(uva.interes.toNumber(), 0)}</span> de interés
                  </>
                )}
                .
              </>
            }
          />
          <div className="grid gap-px overflow-hidden rounded-(--radius-card) border border-border bg-border sm:grid-cols-3">
            {[
              { k: "Con el común cobrás", v: pesos(comun.toNumber(), 0) },
              { k: diferencia >= 0 ? "El UVA te da de más" : "El UVA te da de menos", v: pesos(Math.abs(diferencia), 0), tono: diferencia >= 0 ? "text-gain" : "text-loss" },
              { k: "Dan lo mismo con una inflación de", v: iguala === null ? "—" : `${porcentaje(iguala, 2)} por mes` },
            ].map((x) => (
              <div key={x.k} className="bg-surface px-5 py-4">
                <p className="text-chico text-text-2">{x.k}</p>
                <p className={cn("tabular mt-1 text-[20px] font-medium tracking-[-0.02em]", x.tono)}>{x.v}</p>
              </div>
            ))}
          </div>
          <p className="max-w-xl text-pretty text-text-2">
            {iguala !== null && `Si la inflación termina siendo mayor que ${porcentaje(iguala, 2)} por mes, cobrás más con el UVA; si es menor, con el común. `}
            El UVA sigue a la inflación pase lo que pase; el común ya te dice hoy cuánto vas a cobrar.
          </p>
          <MetricExplainer
            titulo="¿Cómo se calcula el UVA?"
            formula="Cobro = monto × (UVA final ÷ UVA de hoy) × (1 + TNA extra × días ÷ 365)"
            pasos={[
              { etiqueta: "Monto", valor: pesos(monto) },
              { etiqueta: `UVA del ${fechaCorta(hoy.fecha)}`, valor: numero(hoy.valor, 2) },
              { etiqueta: `UVA estimada al ${fechaCorta(vence, true)}`, valor: numero(uvaFinal.toNumber(), 2) },
              { etiqueta: "TNA extra", valor: porcentaje(extra / 100, 2) },
            ]}
            resultado={pesos(uva.total.toNumber(), 2)}
            fuente={`BCRA: UVA publicada hasta el ${fechaCorta(ultima.fecha, true)}; después, tu inflación`}
            ancla="/metodologia#plazo-fijo-uva"
            className="self-start"
          />
        </>
      }
      pie={
        <CompartirResultado
          titulo={`Plazo fijo UVA de ${pesos(monto)} a ${n} días`}
          cifra={pesos(uva.total.toNumber(), 0)}
          detalle={`Con ${porcentaje(inflacion / 100, 1)} de inflación por mes. Con uno común: ${pesos(comun.toNumber(), 0)}.`}
          nombreArchivo="plazo-fijo-uva"
        />
      }
    />
  );
}
