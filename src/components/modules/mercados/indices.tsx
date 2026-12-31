import Link from "next/link";
import { MiniDia } from "@/components/charts/mini-dia";
import { Delta } from "@/components/ui/delta";
import { Destello } from "@/components/ui/destello";
import type { Merval } from "@/lib/data/servicios/mercados";
import type { IndiceEEUU } from "@/lib/data/types";
import { hoyAR } from "@/lib/calculos/fechas";
import { fechaCorta, numero } from "@/lib/format";

/** En tablet las tres tarjetas son angostas: la línea se achica para no encimarse con el porcentaje. */
const LINEA_EN_TABLET = "md:max-lg:h-6 md:max-lg:w-12";

/** "Wall Street hoy" o, si la última rueda es de otro día (a la mañana, un feriado o el fin de semana), de cuál es. */
export function tituloWallStreet(hora: string, ahora: Date = new Date()): string {
  const dia = hoyAR(new Date(hora));
  return dia === hoyAR(ahora) ? "Wall Street hoy" : `Wall Street, cierre del ${fechaCorta(dia, false)}`;
}

/**
 * Cómo viene Wall Street: el S&P 500, el Nasdaq 100 y el Dow Jones, con la misma tarjeta que el Merval. La variación
 * contra el cierre anterior, los puntos y el recorrido de la rueda. Cada una abre la ficha del CEDEAR que lo sigue.
 */
export function IndicesEEUU({ indices }: { indices: IndiceEEUU[] }) {
  if (indices.length === 0) return null;
  return (
    <section aria-labelledby="indices-eeuu" className="mb-12 lg:mb-16">
      <h2 id="indices-eeuu" className="mb-3 text-label">
        {tituloWallStreet(indices[0]!.hora)}
      </h2>
      <ul className="carril relative -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:px-0">
        {indices.map((i) => (
          <li key={i.ticker} className="shrink-0">
            <Link
              href={`/activo/${i.ticker}`}
              className="presionable flex w-[264px] items-center justify-between gap-3 rounded-(--radius-card) border border-border bg-surface px-4 py-3.5 hover:border-border-strong md:w-auto"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-[15px] font-semibold">{i.nombre}</span>
                <Destello valor={i.puntos} className="self-start">
                  <Delta valor={i.variacion} className="font-display text-[26px] leading-tight font-bold tracking-[-0.02em]" />
                </Destello>
                <span className="text-micro text-text-2">
                  <span className="tabular">
                    <Destello valor={i.puntos}>{numero(i.puntos, 0)}</Destello>
                  </span>{" "}
                  puntos
                </span>
              </span>
              <MiniDia puntos={i.recorrido.puntos} previo={i.recorrido.previo} positivo={i.variacion >= 0} ancho={84} alto={36} className={LINEA_EN_TABLET} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * El Merval de hoy, con la misma tarjeta que Wall Street: la variación en pesos grande, los puntos y la variación en
 * dólares abajo, y el recorrido de la rueda al costado (verde o rojo según el día). Es el MSCI Merval (Yahoo).
 */
export function MervalHoy({ merval }: { merval: Merval | null }) {
  if (!merval) return null;
  return (
    <section aria-labelledby="merval-hoy" className="mb-12 lg:mb-16">
      <h2 id="merval-hoy" className="mb-3 text-label">
        Merval hoy
      </h2>
      <div className="grid md:grid-cols-3">
        <div className="flex items-stretch justify-between gap-3 rounded-(--radius-card) border border-border bg-surface px-4 py-3.5">
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-[15px] font-semibold">Merval</span>
            <Destello valor={merval.puntos} className="self-start">
              <Delta valor={merval.variacion} className="font-display text-[26px] leading-tight font-bold tracking-[-0.02em]" />
            </Destello>
            <span className="text-micro text-text-2">
              <span className="tabular">
                <Destello valor={merval.puntos}>{numero(merval.puntos, 0)}</Destello>
              </span>{" "}
              puntos{merval.variacionUsd !== null && (
                <>
                  {" "}
                  · en dólares <Delta valor={merval.variacionUsd} className="text-micro" />
                </>
              )}
            </span>
          </span>
          <span className="flex shrink-0 flex-col items-end justify-between gap-2">
            <span className="font-mono text-[11px] text-text-3">MSCI</span>
            <MiniDia puntos={merval.recorrido.puntos} previo={merval.recorrido.previo} positivo={merval.variacion >= 0} ancho={84} alto={36} className={LINEA_EN_TABLET} />
          </span>
        </div>
      </div>
    </section>
  );
}
