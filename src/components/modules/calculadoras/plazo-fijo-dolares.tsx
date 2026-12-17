"use client";

import { useState } from "react";
import { Cifra } from "@/components/ui/cifra";
import { CompartirResultado } from "@/components/ui/compartir";
import { MetricExplainer } from "@/components/ui/metric-explainer";
import { MoneyInput, NumberField } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { d, interesPlazoFijo, subaDelDolarQueIguala, teaDesdeTna } from "@/lib/calculos";
import { dolares, numero, porcentaje } from "@/lib/format";
import { MarcoCalculadora, Resultado } from "./marco";

const PLAZOS = ["30", "60", "90", "180", "365"] as const;
export type PlazoDolares = (typeof PLAZOS)[number];
const aPorciento = (fraccion: number) => Math.round(fraccion * 10000) / 100;

/** Cuánto da un plazo fijo en dólares y cuánto tiene que subir el dólar para empatar con uno en pesos. */
export function CalculadoraPlazoFijoDolares({ promedio, pesosPorPlazo }: { promedio: { hasta59: number; desde60: number } | null; pesosPorPlazo: Partial<Record<PlazoDolares, number>> }) {
  const [monto, setMonto] = useState(1000);
  const [dias, setDias] = useState<PlazoDolares>("365");
  // La tasa sugerida cambia con el plazo, hasta que la persona escribe la de su banco.
  const [tnaPropia, setTnaPropia] = useState<number | null>(null);

  const sugerida = promedio ? aPorciento(dias === "30" ? promedio.hasta59 : promedio.desde60) : 1;
  const tna = tnaPropia ?? sugerida;
  const n = Number(dias);
  const interes = interesPlazoFijo(monto, d(tna).div(100), n).toNumber();
  const tea = teaDesdeTna(d(tna).div(100), n).toNumber();
  const enPesos = pesosPorPlazo[dias];
  const suba = enPesos ? subaDelDolarQueIguala(enPesos, d(tna).div(100), n).toNumber() : null;

  return (
    <MarcoCalculadora
      ancla="plazo-fijo-dolares"
      entradas={
        <>
          <MoneyInput etiqueta="Monto" moneda="US$" valor={monto} onChange={setMonto} tamano="lg" />
          <div className="flex flex-col gap-1.5">
            <span className="text-label">Plazo</span>
            <SegmentedControl etiqueta="Plazo en días" ancho="lleno" valor={dias} onChange={setDias} opciones={PLAZOS.map((p) => ({ valor: p, etiqueta: `${p} d` }))} />
          </div>
          <NumberField etiqueta="TNA" valor={tna} onChange={setTnaPropia} sufijo="%" min={0} max={30} paso={0.25} decimales={2} />
          <p className="text-micro">
            {promedio
              ? `Sugerimos el promedio de todos los bancos a ${dias === "30" ? "30 días" : "60 días o más"}, según el Banco Central. Cada banco pone la suya: si ya sabés cuánto te paga el tuyo, escribila.`
              : "Escribí la tasa que te paga tu banco."}
          </p>
        </>
      }
      resultado={
        <>
          <Resultado
            etiqueta={`En ${n} días ganás`}
            cifra={<Cifra valor={interes} moneda="US$" decimales={2} />}
            detalle={
              <>
                Cobrás <span className="tabular font-medium text-text">{dolares(monto + interes, 2)}</span> al vencimiento.
                {n < 365 && <> Si lo renovás todo el año, rinde {porcentaje(tea, 2)} TEA.</>}
              </>
            }
          />
          {suba !== null && enPesos && (
            <div className="rounded-(--radius-card) border border-border bg-surface px-5 py-5">
              <h2 className="text-[17px] font-semibold">¿Y si lo ponías en pesos?</h2>
              <p className="mt-1.5 text-pretty text-text-2">
                El mejor plazo fijo en pesos a {n} días paga {porcentaje(enPesos, 2)} TNA. Terminan igual si el dólar sube <span className="tabular font-medium text-text">{porcentaje(suba, 1)}</span> en esos días: si sube más,
                rinde más el de dólares; si sube menos, el de pesos.
              </p>
              <p className="mt-2 text-micro">No cuenta la diferencia entre el precio de compra y el de venta del dólar.</p>
            </div>
          )}
          <MetricExplainer
            titulo="¿Cómo se calculan los intereses?"
            formula="Intereses = monto × TNA × días ÷ 365"
            pasos={[
              { etiqueta: "Monto", valor: dolares(monto) },
              { etiqueta: "TNA", valor: porcentaje(tna / 100, 2) },
              { etiqueta: "Días", valor: numero(n, 0) },
            ]}
            resultado={dolares(interes, 2)}
            fuente="Fórmula de interés simple del plazo fijo tradicional"
            ancla="/metodologia#plazo-fijo-dolares"
            className="self-start"
          />
        </>
      }
      pie={<CompartirResultado titulo={`Plazo fijo de ${dolares(monto)} a ${n} días`} cifra={`+ ${dolares(interes, 2)}`} detalle={`Al ${porcentaje(tna / 100, 2)} TNA.`} nombreArchivo="plazo-fijo-dolares" />}
    />
  );
}
