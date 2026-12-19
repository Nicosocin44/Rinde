import type { ReactNode } from "react";
import type { EmisionLetra } from "@data/ar/licitaciones";
import { Sparkline } from "@/components/charts/sparkline";
import { conArticulo, filasLicitaciones, montoColocado, resumenLicitaciones, resumenRuedas, ruedasParaMostrar, type RuedaLetra } from "@/lib/activos/letras";
import type { Pregunta } from "@/lib/activos/preguntas";
import type { Lecap } from "@/lib/data/types";
import { cn } from "@/lib/cn";
import { fechaCorta, numero, porcentaje } from "@/lib/format";
import { Respuesta } from "./preguntas";

/** Lo que cada LECAP o BONCAP tiene de propio: su historia reciente, cómo la colocó el Tesoro y sus preguntas. */

/** Prosa que acompaña a cada sección: en la voz de los títulos, no en gris (DISENO.md, 19/12/2026). */
const PARRAFO = "max-w-xl text-bajada-chica";

/** Cómo cambió la tasa desde que la guardamos. No va si todavía hay pocos cierres (una letra recién salida). */
export function HistoriaLetra({ ruedas, hoy }: { ruedas: RuedaLetra[]; hoy: string }) {
  const filas = ruedasParaMostrar(ruedas);
  const resumen = resumenRuedas(filas, ruedas, hoy);
  if (!resumen) return null;
  return (
    <section aria-labelledby="historia-letra" className="flex min-w-0 flex-col gap-4">
      <h2 id="historia-letra" className="text-h3">
        Cómo cambió su tasa
      </h2>
      <p className={PARRAFO}>{resumen}</p>
      <Sparkline valores={ruedas.map((r) => r.tea)} ancho={560} alto={72} tono="neutro" relleno className="h-auto w-full" />
      <Tabla
        columnas={["Día", "Precio", "TEA"]}
        filas={filas.map((r) => [r.fecha === hoy ? "Hoy" : fechaCorta(r.fecha), numero(r.precio, 2), porcentaje(r.tea, 1)])}
      />
    </section>
  );
}

/** Cuándo la sacó el Tesoro, a qué tasa, y cómo se compara con comprarla hoy en el mercado. */
export function LicitacionesLetra({ l, emision }: { l: Lecap; emision: EmisionLetra | null }) {
  if (!emision) return null;
  return (
    <section aria-labelledby="licitaciones-letra" className="flex min-w-0 flex-col gap-4">
      <h2 id="licitaciones-letra" className="text-h3">
        Cómo salió al mercado
      </h2>
      <p className={PARRAFO}>{resumenLicitaciones(emision, l)}</p>
      <p className={PARRAFO}>{emision.nota}</p>
      <Tabla
        columnas={["Licitación", "Precio", "Por mes", "Colocó"]}
        filas={[
          ...filasLicitaciones(emision, l).map((x) => [fechaCorta(x.fecha, true), numero(x.precio, 2), porcentaje(x.tem, 2), montoColocado(x.millones)]),
          ["Hoy", numero(l.precio, 2), porcentaje(l.tem, 2), "—"],
        ]}
      />
    </section>
  );
}

export function PreguntasLetra({ l, preguntas }: { l: Lecap; preguntas: Pregunta[] }) {
  return (
    <section aria-labelledby="preguntas-letra" className="mt-12 lg:mt-16">
      <h2 id="preguntas-letra" className="mb-4 text-h3">
        Cómo funciona {conArticulo(l)}
      </h2>
      <div className="grid gap-x-14 sm:grid-cols-2">
        {preguntas.map((p) => (
          <Respuesta key={p.pregunta} {...p} />
        ))}
      </div>
    </section>
  );
}

/** Tabla corta: la primera columna a la izquierda, los números a la derecha y la última fila (lo más nuevo) destacada. */
function Tabla({ columnas, filas }: { columnas: string[]; filas: ReactNode[][] }) {
  return (
    <table className="tabular w-full text-chico sm:text-[15px]">
      <thead>
        <tr className="text-micro text-text-3">
          {columnas.map((c, i) => (
            <th key={c} scope="col" className={i ? "pb-2 pl-3 text-right font-normal" : "pb-2 text-left font-normal"}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map(([primera, ...resto], i) => (
          <tr key={i} className={cn("border-t border-border", i === filas.length - 1 ? "font-medium" : "font-normal")}>
            <th scope="row" className="py-3 text-left whitespace-nowrap [font-weight:inherit]">
              {primera}
            </th>
            {resto.map((v, j) => (
              <td key={j} className="py-3 pl-3 text-right">
                {v}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
