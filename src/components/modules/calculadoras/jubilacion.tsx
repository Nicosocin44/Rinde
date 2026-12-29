"use client";

import { useMemo, useState } from "react";
import { AreaApilada, type PuntoApilado } from "@/components/charts/area-apilada";
import { CompartirResultado } from "@/components/ui/compartir";
import { NumberField } from "@/components/ui/money-input";
import { Renglon } from "@/components/ui/renglon";
import { cuentaJubilacion, JUBILACION, type EntradaJubilacion } from "@/lib/calculadoras/cuentas";
import { dolares, pesosCompacto, porcentaje } from "@/lib/format";
import { Frase, HuecoMonto, HuecoNumero } from "./frase";
import { Leyenda } from "./leyenda";
import { MarcoCalculadora, Respuesta } from "./marco";
import { TituloCalculadora } from "./titulo";

const tasa = (v: number) => porcentaje(v / 100, Number.isInteger(v) ? 0 : 1);

/**
 * Jubilación, en dólares y con tasa REAL (descontada la inflación en dólares): así la meta no se "achica" sola.
 * Capital necesario = gasto anual / tasa de retiro (regla del 4 %). Las metas de ahorro tienen su propia pantalla (/calculadoras/metas).
 */
export function Jubilacion() {
  const [e, setE] = useState<EntradaJubilacion>(JUBILACION);
  const cambiar = (campo: keyof EntradaJubilacion) => (v: number) => setE((t) => ({ ...t, [campo]: v }));
  const [scrub, setScrub] = useState<PuntoApilado | null>(null);
  const r = useMemo(() => cuentaJubilacion(e), [e]);
  const enAnios = `${e.anios} ${e.anios === 1 ? "año" : "años"}`;
  const fin = r.serie.at(-1)!;
  const mostrado = scrub ?? fin;

  return (
    <MarcoCalculadora
      tema="lila"
      ancla="jubilacion"
      titulo={<TituloCalculadora corto="Jubilación">¿Cuánto tengo que ahorrar por mes para jubilarme?</TituloCalculadora>}
      frase={
        <Frase etiqueta="Tu jubilación">
          Me jubilo en <HuecoNumero etiqueta="Tiempo hasta jubilarte" valor={e.anios} onChange={(v) => cambiar("anios")(Math.round(v))} sufijo={e.anios === 1 ? "año" : "años"} min={1} max={45} /> y quiero gastar{" "}
          <HuecoMonto etiqueta="Querés gastar por mes" moneda="US$" valor={e.gastoMensual} onChange={cambiar("gastoMensual")} /> por mes. Ya tengo{" "}
          <HuecoMonto etiqueta="Ya tenés ahorrado" moneda="US$" valor={e.actual} onChange={cambiar("actual")} /> ahorrados.
        </Frase>
      }
      respuesta={
        <Respuesta
          tema="lila"
          etiqueta="Tenés que ahorrar por mes"
          cifra={r.aporte}
          moneda="USD"
          nota={
            r.aporte === 0 ? (
              "Con lo que ya tenés, llegás sin poner más."
            ) : (
              <>
                Así juntás <strong className="tabular">{dolares(r.objetivo, 0)}</strong> en {enAnios}.
              </>
            )
          }
          datos={[
            { k: "Lo que ponés en total", v: dolares(fin.base, 0) },
            { k: "Lo que ganás", v: dolares(fin.extra, 0) },
          ]}
        >
          <CompartirResultado
            tamano="sm"
            texto="Compartir"
            color="lila"
            titulo={`Para jubilarme gastando ${dolares(e.gastoMensual, 0)} por mes`}
            cifra={`${dolares(r.aporte, 0)} por mes`}
            detalle={`Durante ${enAnios}, con ${porcentaje(e.tasaReal / 100, 1)} de rendimiento real.`}
            nombreArchivo="jubilacion"
          />
        </Respuesta>
      }
    >
      <Leyenda pone="Lo que ponés" gana="Lo que ganás" lectura={`Año ${mostrado.x}: ${pesosCompacto(mostrado.base + mostrado.extra, "US$")}`} />
      <AreaApilada color="var(--tema)" puntos={r.serie} onScrub={setScrub} formatoY={(v) => pesosCompacto(v, "US$")} formatoX={(x) => (x === 0 ? "Hoy" : `${x} ${x === 1 ? "año" : "años"}`)} />
      <div className="mt-8 border-t border-border">
        <Renglon titulo="Cuánto rinde" respuesta={`${tasa(e.tasaReal)} por año, sobre la inflación`}>
          <div className="grid gap-5 sm:grid-cols-[260px_minmax(0,1fr)] sm:items-end sm:gap-8">
            <NumberField etiqueta="Rendimiento real anual" valor={e.tasaReal} onChange={cambiar("tasaReal")} sufijo="% sobre inflación" min={-5} max={20} paso={0.5} decimales={1} />
            <p className="max-w-xl text-bajada-chica">Es lo que gana tu plata por encima de la inflación en dólares. Así, los {dolares(e.gastoMensual, 0)} por mes compran lo mismo que hoy.</p>
          </div>
        </Renglon>
        <Renglon titulo="Cuánto sacás por año" respuesta={`${tasa(e.retiro)} de lo que juntaste`}>
          <div className="grid gap-5 sm:grid-cols-[260px_minmax(0,1fr)] sm:items-start sm:gap-8">
            <NumberField etiqueta="Tasa de retiro anual" valor={e.retiro} onChange={cambiar("retiro")} sufijo="%" min={1} max={10} paso={0.5} decimales={1} />
            <p className="max-w-xl text-bajada-chica">
              La regla del 4 %: si cada año sacás ese porcentaje, ajustado por inflación, históricamente la plata alcanzó para unos 30 años en carteras diversificadas de EE. UU. Es una referencia, no una
              garantía: para más años, conviene entre 3 % y 3,5 %.
            </p>
          </div>
        </Renglon>
      </div>
    </MarcoCalculadora>
  );
}
