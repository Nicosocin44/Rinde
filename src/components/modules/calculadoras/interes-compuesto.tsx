"use client";

import { useMemo, useState } from "react";
import { AreaApilada, type PuntoApilado } from "@/components/charts/area-apilada";
import { CompartirResultado } from "@/components/ui/compartir";
import { NumberField } from "@/components/ui/money-input";
import { Renglon } from "@/components/ui/renglon";
import { COMPUESTO_ARS, COMPUESTO_USD, cuentaCompuesto, enPorcentaje } from "@/lib/calculadoras/cuentas";
import { dinero, pesosCompacto, porcentaje, simboloMoneda } from "@/lib/format";
import { Frase, HuecoLista, HuecoMonto, HuecoNumero } from "./frase";
import { Leyenda } from "./leyenda";
import { MarcoCalculadora, Respuesta } from "./marco";
import { TituloCalculadora } from "./titulo";

type Moneda = "ARS" | "USD";
type Valores = { capital: number; aporte: number; tea: number; inflacion: number };

/** Un porcentaje como lo escribió el usuario: "22 %" o "2,5 %". */
const tasa = (v: number) => porcentaje(v / 100, Number.isInteger(v) ? 0 : 1);
const enAnios = (n: number) => `${n} ${n === 1 ? "año" : "años"}`;

export function InteresCompuesto({ teaSugerida, inflacionSugerida }: { teaSugerida: number; inflacionSugerida: number }) {
  const [moneda, setMoneda] = useState<Moneda>("ARS");
  // Cada moneda guarda sus montos y tasas: al ir y volver no se pierde lo que escribiste.
  const [valores, setValores] = useState<Record<Moneda, Valores>>(() => ({
    ARS: { capital: COMPUESTO_ARS.capital, aporte: COMPUESTO_ARS.aporte, tea: enPorcentaje(teaSugerida), inflacion: enPorcentaje(inflacionSugerida) },
    USD: COMPUESTO_USD,
  }));
  const [anios, setAnios] = useState<number>(COMPUESTO_ARS.anios);
  const [scrub, setScrub] = useState<PuntoApilado | null>(null);

  const { capital, aporte, tea, inflacion } = valores[moneda];
  const cambiar = (campo: keyof Valores) => (v: number) => setValores((t) => ({ ...t, [moneda]: { ...t[moneda], [campo]: v } }));
  const enDolares = moneda === "USD";
  const simbolo = simboloMoneda(moneda);
  const $ = (v: number) => dinero(v, moneda, 0);

  const r = useMemo(() => cuentaCompuesto({ capital, aporte, tea, inflacion, anios }), [capital, aporte, tea, inflacion, anios]);
  const mostrado = scrub ?? { x: anios, base: r.aportado, extra: r.intereses };

  return (
    <MarcoCalculadora
      tema="lila"
      ancla="interes-compuesto"
      titulo={<TituloCalculadora corto="Interés compuesto">¿Cuánto junto si ahorro todos los meses?</TituloCalculadora>}
      frase={
        <Frase etiqueta="Tu ahorro">
          Ahorro en{" "}
          <HuecoLista
            etiqueta="Moneda"
            valor={moneda}
            onChange={(v) => {
              setMoneda(v);
              setScrub(null);
            }}
            opciones={[
              { valor: "ARS", etiqueta: "pesos" },
              { valor: "USD", etiqueta: "dólares" },
            ]}
            cola="."
          />{" "}
          Arranco con <HuecoMonto etiqueta="Capital inicial" moneda={simbolo} valor={capital} onChange={cambiar("capital")} /> y sumo{" "}
          <HuecoMonto etiqueta="Aporte por mes" moneda={simbolo} valor={aporte} onChange={cambiar("aporte")} /> por mes, al{" "}
          <HuecoNumero etiqueta="Tasa anual (TEA)" valor={tea} onChange={cambiar("tea")} sufijo="%" min={-50} max={500} paso={0.5} decimales={1} /> anual, durante{" "}
          <HuecoNumero etiqueta="Plazo" valor={anios} onChange={(v) => setAnios(Math.round(v))} sufijo={anios === 1 ? "año" : "años"} min={1} max={40} cola="." />
        </Frase>
      }
      respuesta={
        <Respuesta
          tema="lila"
          etiqueta={`En ${enAnios(anios)} juntás`}
          cifra={r.final}
          moneda={moneda}
          nota={
            <>
              Con la inflación descontada, son <strong className="tabular">{$(r.real)}</strong> de hoy.
            </>
          }
          datos={[
            { k: "Lo que ponés", v: $(r.aportado) },
            { k: "Lo que ganás", v: $(r.intereses) },
          ]}
        >
          <CompartirResultado
            tamano="sm"
            texto="Compartir"
            color="lila"
            titulo={`Con ${$(aporte)} por mes durante ${enAnios(anios)}`}
            cifra={$(r.final)}
            detalle={`Al ${porcentaje(tea / 100, 1)} anual. Ganás ${$(r.intereses)} de intereses.`}
            nombreArchivo="interes-compuesto"
          />
        </Respuesta>
      }
    >
      <Leyenda pone="Lo que ponés" gana="Lo que ganás" lectura={`Año ${mostrado.x}: ${pesosCompacto(mostrado.base + mostrado.extra, simbolo)}`} />
      <AreaApilada color="var(--tema)" puntos={r.serie} onScrub={setScrub} formatoY={(v) => pesosCompacto(v, simbolo)} formatoX={(x) => (x === 0 ? "Hoy" : `${x} ${x === 1 ? "año" : "años"}`)} />
      <div className="mt-8 border-t border-border">
        <Renglon titulo="Inflación" respuesta={`${tasa(inflacion)} por año`}>
          <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-end sm:gap-8">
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
            <p className="max-w-xl text-bajada-chica">
              {enDolares
                ? `En dólares arranca con ${tasa(COMPUESTO_USD.inflacion)}, como ejemplo. Poné la que te parezca.`
                : "Es la que espera el mercado para los próximos 12 meses. Si creés que va a ser otra, cambiala."}
            </p>
          </div>
        </Renglon>
        <Renglon titulo="De dónde sale la tasa" respuesta={enDolares ? "Un ejemplo" : "La mejor sin plazo de hoy"}>
          <p className="max-w-2xl text-bajada-chica">
            {enDolares
              ? `En dólares no hay una tasa del día para sugerir: arranca con ${tasa(COMPUESTO_USD.tea)} anual. Poné la tuya.`
              : `Arranca con ${tasa(enPorcentaje(teaSugerida))}, la tasa anual (TEA) más alta que pagan hoy sin plazo. Nadie la garantiza por ${enAnios(anios)}: probá también con una más baja.`}
          </p>
        </Renglon>
      </div>
    </MarcoCalculadora>
  );
}
