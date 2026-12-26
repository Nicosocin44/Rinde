"use client";

import { useMemo, useState } from "react";
import { AreaApilada, type PuntoApilado } from "@/components/charts/area-apilada";
import { CompartirResultado } from "@/components/ui/compartir";
import { cuentaInflacion, fechaInicialInflacion, INFLACION } from "@/lib/calculadoras/cuentas";
import type { PuntoSerie } from "@/lib/data/types";
import { mesAnio, mesLargo, pesos, pesosCompacto, porcentaje } from "@/lib/format";
import { Frase, HuecoLista, HuecoMonto } from "./frase";
import { Leyenda } from "./leyenda";
import { MarcoCalculadora, Respuesta } from "./marco";
import { TituloCalculadora } from "./titulo";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"].map((etiqueta, i) => ({ valor: i + 1, etiqueta }));

/** "¿Cuánto valen hoy $X de [fecha]?" con el IPC del INDEC (índice armado con el producto acumulado). */
export function CalculadoraInflacion({ serie }: { serie: PuntoSerie[] }) {
  const ultimo = serie.at(-1)!.fecha;
  const [monto, setMonto] = useState<number>(INFLACION.monto);
  const [fecha, setFecha] = useState(() => fechaInicialInflacion(serie));
  const [scrub, setScrub] = useState<PuntoApilado | null>(null);
  const { mes, anio } = fecha;
  const r = useMemo(() => cuentaInflacion(serie, monto, anio, mes), [serie, monto, anio, mes]);
  const anios = useMemo(() => [...new Set(serie.map((p) => Number(p.fecha.slice(0, 4))))].sort((a, b) => b - a).map((a) => ({ valor: a, etiqueta: String(a) })), [serie]);

  const puntos = r?.camino.map((p, x) => ({ x, base: monto, extra: p.valor - monto })) ?? [];
  const mesDe = (x: number) => mesAnio(`${r?.camino[x]?.mes ?? ultimo.slice(0, 7)}-01`);
  const leido = scrub ?? puntos.at(-1);
  const cuando = `${MESES[mes - 1]!.etiqueta} de ${anio}`;

  return (
    <MarcoCalculadora
      tema="coral"
      ancla="inflacion"
      titulo={<TituloCalculadora corto="Inflación">¿Cuánto valen hoy mis pesos de antes?</TituloCalculadora>}
      frase={
        <Frase etiqueta="Tus pesos de antes">
          Tenía <HuecoMonto etiqueta="Monto" valor={monto} onChange={setMonto} /> a fines de <HuecoLista etiqueta="Mes" valor={mes} onChange={(m) => setFecha({ mes: m, anio })} opciones={MESES} /> de{" "}
          <HuecoLista etiqueta="Año" valor={anio} onChange={(a) => setFecha({ mes, anio: a })} opciones={anios} cola="." />
        </Frase>
      }
      respuesta={
        r ? (
          <Respuesta
            tema="coral"
            etiqueta="Para comprar lo mismo, hoy necesitás"
            cifra={r.hoy}
            datos={[
              { k: "Los precios subieron", v: porcentaje(r.acumulada, 1) },
              { k: "Pasaron", v: r.meses === 1 ? "1 mes" : `${r.meses} meses` },
            ]}
          >
            <CompartirResultado
              tamano="sm"
              texto="Compartir"
              color="coral"
              titulo={`${pesos(monto)} de ${cuando} hoy son`}
              cifra={pesos(r.hoy)}
              detalle={`Inflación acumulada: ${porcentaje(r.acumulada, 1)} (IPC, INDEC).`}
              nombreArchivo="inflacion"
            />
          </Respuesta>
        ) : (
          <section aria-label="Resultado" aria-live="polite" className="sobre-color flex flex-col justify-center rounded-(--radius-panel) bg-coral p-5 sm:p-7">
            <p className="text-h3">Todavía no hay datos de {cuando}.</p>
            <p className="mt-2 text-bajada-chica">El último mes publicado es {mesLargo(ultimo)}. Elegí ese o uno anterior.</p>
          </section>
        )
      }
    >
      {r && puntos.length > 1 && leido && (
        <>
          <Leyenda pone={`Lo que tenías en ${mesDe(0)}`} gana="Lo que subieron los precios" lectura={`${mesDe(leido.x)}: ${pesos(leido.base + leido.extra)}`} />
          <AreaApilada color="var(--tema)" puntos={puntos} onScrub={setScrub} formatoY={(v) => pesosCompacto(v)} formatoX={mesDe} descripcion={`Cuánto hace falta para comprar lo mismo que con ${pesos(monto)} en ${cuando}, mes a mes`} />
        </>
      )}
      <p className="mt-5 text-chico text-text-3">Con el índice de precios del INDEC hasta {mesLargo(ultimo)}, el último publicado. Toma los precios al cierre de cada mes.</p>
    </MarcoCalculadora>
  );
}
