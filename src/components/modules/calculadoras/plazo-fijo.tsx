"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CompartirResultado } from "@/components/ui/compartir";
import { MetricExplainer } from "@/components/ui/metric-explainer";
import { Renglon } from "@/components/ui/renglon";
import { cn } from "@/lib/cn";
import { cuentaPlazoFijo, enPorcentaje, PLAZO_FIJO } from "@/lib/calculadoras/cuentas";
import { delta, numero, pesos, porcentaje } from "@/lib/format";
import { Frase, HuecoLista, HuecoMonto, HuecoNumero } from "./frase";
import { MarcoCalculadora, Respuesta } from "./marco";
import { TituloCalculadora } from "./titulo";

const PLAZOS = [30, 60, 90, 180, 365].map((d) => ({ valor: d, etiqueta: `${d} días` }));

export function CalculadoraPlazoFijo({ tnaSugerida, bancoSugerido, inflacionMensual }: { tnaSugerida: number; bancoSugerido: string | null; inflacionMensual: number }) {
  const [monto, setMonto] = useState<number>(PLAZO_FIJO.monto);
  const sugerida = enPorcentaje(tnaSugerida, 2);
  const [tna, setTna] = useState(sugerida);
  const [dias, setDias] = useState<number>(PLAZO_FIJO.dias);
  const r = useMemo(() => cuentaPlazoFijo({ monto, tna, dias, inflacionMensual }), [monto, tna, dias, inflacionMensual]);

  return (
    <MarcoCalculadora
      tema="celeste"
      ancla="plazo-fijo"
      titulo={<TituloCalculadora corto="Plazo fijo">¿Cuánto cobro y le gano a la inflación?</TituloCalculadora>}
      frase={
        <Frase etiqueta="Tu plazo fijo">
          Pongo <HuecoMonto etiqueta="Monto" valor={monto} onChange={setMonto} /> en un plazo fijo a <HuecoLista etiqueta="Plazo" valor={dias} onChange={setDias} opciones={PLAZOS} cola="," /> al{" "}
          <HuecoNumero etiqueta="TNA" valor={tna} onChange={setTna} sufijo="%" min={0} max={300} paso={0.25} decimales={2} /> de TNA.
        </Frase>
      }
      respuesta={
        <Respuesta
          tema="celeste"
          etiqueta={`En ${dias} días cobrás`}
          cifra={r.cobra}
          datos={[
            { k: "Ganás", v: pesos(r.interes) },
            { k: r.real >= 0 ? "Le ganás a la inflación por" : "Perdés contra la inflación por", v: porcentaje(Math.abs(r.real), 2) },
          ]}
        >
          <CompartirResultado
            tamano="sm"
            texto="Compartir"
            color="celeste"
            titulo={`Plazo fijo de ${pesos(monto)} a ${dias} días`}
            cifra={`+ ${pesos(r.interes)}`}
            detalle={`Al ${porcentaje(tna / 100, 2)} TNA (${porcentaje(r.tea, 1)} TEA).`}
            nombreArchivo="plazo-fijo"
          />
        </Respuesta>
      }
    >
      <Carrera
        titulo={`En ${dias} días`}
        filas={[
          { nombre: "Tu plazo fijo", valor: r.rinde, destacada: true },
          { nombre: "La inflación esperada", valor: r.inflacionPeriodo },
        ]}
      />
      <div className="mt-8 border-t border-border">
        <Renglon titulo="Si lo renovás todo el año" respuesta={`${porcentaje(r.tea, 2)} TEA`}>
          <p className="max-w-2xl text-bajada-chica">
            Si cada {dias} días volvés a poner todo, con los intereses adentro y a la misma tasa, en un año ganás {porcentaje(r.tea, 2)}. Es la tasa que sirve para comparar con otras opciones.
          </p>
        </Renglon>
        <Renglon titulo="De dónde sale la tasa" respuesta={bancoSugerido ?? undefined}>
          <div className="flex flex-col items-start gap-4">
            <p className="max-w-2xl text-bajada-chica">
              {bancoSugerido ? `Arranca con la TNA a 30 días más alta de hoy: ${porcentaje(sugerida / 100, 2)}, en ${bancoSugerido}. Si tu banco paga otra, escribila en la frase.` : "Escribí en la frase la TNA que te ofrece tu banco."} La inflación es la que espera el
              mercado: {porcentaje(inflacionMensual, 1)} por mes.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/pesos/plazo-fijo" className="text-chico font-semibold text-accent hover:underline">
                Ver lo que paga cada banco
              </Link>
              <MetricExplainer
                etiqueta="Ver la cuenta de los intereses"
                titulo="¿Cómo se calculan los intereses?"
                formula="Intereses = monto × TNA × días ÷ 365"
                pasos={[
                  { etiqueta: "Monto", valor: pesos(monto) },
                  { etiqueta: "TNA", valor: porcentaje(tna / 100, 2) },
                  { etiqueta: "Días", valor: numero(dias, 0) },
                ]}
                resultado={pesos(r.interes, 2)}
                fuente="Fórmula de interés simple del plazo fijo tradicional"
                ancla="/metodologia#plazo-fijo"
              />
            </div>
          </div>
        </Renglon>
      </div>
    </MarcoCalculadora>
  );
}

/** Dos barras que corren desde el mismo punto: se ve de un golpe quién gana y por cuánto. */
function Carrera({ titulo, filas }: { titulo: string; filas: { nombre: string; valor: number; destacada?: boolean }[] }) {
  const maximo = Math.max(...filas.map((f) => f.valor), 1e-9);
  return (
    <section aria-label={titulo}>
      <h2 className="text-h3">{titulo}</h2>
      <ul className="mt-4 flex flex-col gap-4">
        {filas.map((f) => (
          <li key={f.nombre}>
            <p className="flex items-baseline justify-between gap-4 text-[16px]">
              <span>{f.nombre}</span>
              <span className="tabular font-display text-[19px] font-bold tracking-[-0.02em]">{delta(f.valor, 2).replace("+", "")}</span>
            </p>
            <div aria-hidden className="mt-1.5 h-3 overflow-hidden rounded-full bg-surface-2">
              <div className={cn("h-full origin-left rounded-full transition-transform duration-(--duration-long) ease-(--ease-standard)", f.destacada ? "bg-(--tema)" : "bg-text-3/50")} style={{ transform: `scaleX(${Math.max(0, f.valor) / maximo})` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
