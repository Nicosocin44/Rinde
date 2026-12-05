"use client";

import { useMemo, useState } from "react";
import { AreaApilada, type PuntoApilado } from "@/components/charts/area-apilada";
import { Cifra } from "@/components/ui/cifra";
import { CompartirResultado } from "@/components/ui/compartir";
import { MoneyInput, NumberField } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { proyeccion, tasaPorPeriodo, valorReal } from "@/lib/calculos";
import { dolares, pesos, pesosCompacto, porcentaje } from "@/lib/format";
import { MarcoCalculadora, Resultado } from "./marco";

type Moneda = "ARS" | "USD";
type Valores = { capital: number; aporte: number; tea: number; inflacion: number };

/** En dólares no hay una tasa del día para sugerir: arranca con un ejemplo, que se cambia. */
const EJEMPLO_USD: Valores = { capital: 1_000, aporte: 100, tea: 4, inflacion: 2.5 };

/** Un porcentaje como lo escribió el usuario: "22 %" o "2,5 %". */
const tasa = (v: number) => porcentaje(v / 100, Number.isInteger(v) ? 0 : 1);

export function InteresCompuesto({ teaSugerida, inflacionSugerida }: { teaSugerida: number; inflacionSugerida: number }) {
  const [moneda, setMoneda] = useState<Moneda>("ARS");
  // Cada moneda guarda sus montos y tasas: al ir y volver no se pierde lo que escribiste.
  const [valores, setValores] = useState<Record<Moneda, Valores>>(() => ({
    ARS: { capital: 1_000_000, aporte: 100_000, tea: Math.round(teaSugerida * 1000) / 10, inflacion: Math.round(inflacionSugerida * 1000) / 10 },
    USD: EJEMPLO_USD,
  }));
  const [anios, setAnios] = useState(10);
  const [scrub, setScrub] = useState<PuntoApilado | null>(null);

  const { capital, aporte, tea, inflacion } = valores[moneda];
  const cambiar = (campo: keyof Valores) => (v: number) => setValores((t) => ({ ...t, [moneda]: { ...t[moneda], [campo]: v } }));
  const enDolares = moneda === "USD";
  const simbolo = enDolares ? "US$" : "$";
  const monto = (v: number) => (enDolares ? dolares(v, 0) : pesos(v));

  const { serie, final, aportado, intereses, real } = useMemo(() => {
    const i = tasaPorPeriodo(tea / 100, 12);
    // Los aportes van a fin de cada mes (la opción de aportar al inicio se sacó: cambiaba muy poco y sumaba una decisión).
    const p = proyeccion(capital, aporte, i, anios * 12, false);
    const ultimo = p[p.length - 1]!;
    return {
      serie: p.filter((q) => q.periodo % 12 === 0).map((q) => ({ x: q.periodo / 12, base: q.aportado.toNumber(), extra: q.intereses.toNumber() })),
      final: ultimo.total.toNumber(),
      aportado: ultimo.aportado.toNumber(),
      intereses: ultimo.intereses.toNumber(),
      real: valorReal(ultimo.total, inflacion / 100, anios).toNumber(),
    };
  }, [capital, aporte, tea, anios, inflacion]);

  const mostrado = scrub ?? { x: anios, base: aportado, extra: intereses };

  return (
    <MarcoCalculadora
      ancla="interes-compuesto"
      entradas={
        <>
          <SegmentedControl
            etiqueta="Moneda"
            ancho="lleno"
            valor={moneda}
            onChange={(v) => {
              setMoneda(v);
              setScrub(null);
            }}
            opciones={[
              { valor: "ARS", etiqueta: "En pesos" },
              { valor: "USD", etiqueta: "En dólares" },
            ]}
          />
          <MoneyInput etiqueta="Capital inicial" moneda={simbolo} valor={capital} onChange={cambiar("capital")} />
          <MoneyInput etiqueta="Aporte por mes" moneda={simbolo} valor={aporte} onChange={cambiar("aporte")} />
          <NumberField etiqueta={enDolares ? "Tasa anual en dólares (TEA)" : "Tasa anual (TEA)"} valor={tea} onChange={cambiar("tea")} sufijo="%" min={-50} max={500} paso={0.5} decimales={1} />
          <Slider etiqueta="Plazo" valor={anios} onChange={setAnios} min={1} max={40} formato={(v) => `${v} ${v === 1 ? "año" : "años"}`} />
          <NumberField
            etiqueta={enDolares ? "Inflación anual en dólares" : "Inflación anual supuesta"}
            valor={inflacion}
            onChange={cambiar("inflacion")}
            sufijo="%"
            min={0}
            max={500}
            paso={enDolares ? 0.5 : 1}
            decimales={1}
          />
          <p className="text-micro">
            {enDolares
              ? `En dólares no hay una tasa del día para sugerir: arranca con ${tasa(EJEMPLO_USD.tea)} anual y ${tasa(EJEMPLO_USD.inflacion)} de inflación, como ejemplo. Cambialas por las tuyas.`
              : "La tasa sugerida es la mejor TEA sin plazo de hoy y la inflación, la que espera el mercado (REM) para los próximos 12 meses. Cambialas para ver otros escenarios."}
          </p>
        </>
      }
      resultado={
        <>
          <Resultado
            etiqueta={`En ${anios} ${anios === 1 ? "año" : "años"} vas a tener`}
            cifra={<Cifra valor={final} moneda={simbolo} decimales={0} />}
            detalle={
              <>
                Pusiste <span className="tabular font-medium text-text">{monto(aportado)}</span> y ganaste <span className="tabular font-medium text-text">{monto(intereses)}</span> de intereses. En{" "}
                {enDolares ? "dólares" : "pesos"} de hoy (con {tasa(inflacion)} de inflación anual) son <span className="tabular font-medium text-text">{monto(real)}</span>.
              </>
            }
          />
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-chico text-text-2">
            <span className="inline-flex items-center gap-2">
              <span className="size-2.5 rounded-[3px] bg-text-3/40" /> Lo que ponés
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-2.5 rounded-[3px] bg-accent/70" /> Lo que ganás
            </span>
            <span className="tabular ml-auto">
              Año {mostrado.x}: {pesosCompacto(mostrado.base + mostrado.extra, simbolo)}
            </span>
          </div>
          <AreaApilada puntos={serie} onScrub={setScrub} formatoY={(v) => pesosCompacto(v, simbolo)} formatoX={(x) => (x === 0 ? "Hoy" : `${x}a`)} />
        </>
      }
      pie={<CompartirResultado titulo={`Con ${monto(aporte)} por mes durante ${anios} años`} cifra={monto(final)} detalle={`Al ${porcentaje(tea / 100, 1)} anual. Ganás ${monto(intereses)} de intereses.`} nombreArchivo="interes-compuesto" />}
    />
  );
}
