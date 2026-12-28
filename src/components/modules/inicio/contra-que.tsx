import { ButtonLink } from "@/components/ui/button";
import { delta } from "@/lib/format";
import type { PuntoComparacion } from "./historia/datos";

const SERIES = [
  { clave: "dolar", nombre: "Dólar MEP", color: "var(--c-text-3)", trazo: 2 },
  { clave: "inflacion", nombre: "Inflación", color: "var(--c-loss)", trazo: 2 },
  { clave: "cartera", nombre: "La cartera", color: "var(--c-gain)", trazo: 3 },
] as const;

/** Mi cartera, mostrada con la cartera de ejemplo: contra la inflación y contra el dólar, en base 100. */
export function ContraQue({ serie, vsInflacion, vsDolar }: { serie: PuntoComparacion[]; vsInflacion: number; vsDolar: number }) {
  const valores = serie.flatMap((p) => [p.cartera, p.inflacion, p.dolar]);
  const min = Math.min(...valores) * 0.98;
  const max = Math.max(...valores) * 1.02;
  const W = 600;
  const H = 220;
  const x = (i: number) => (i / (serie.length - 1)) * W;
  const y = (v: number) => H - ((v - min) / (max - min)) * H;
  const camino = (k: (typeof SERIES)[number]["clave"]) => serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(" ");
  return (
    <section aria-labelledby="titulo-cartera" className="grid gap-8 rounded-(--radius-panel) border border-border bg-bg-raised p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center lg:gap-14 lg:p-10">
      <div>
        <h2 id="titulo-cartera" className="text-h2 text-balance">
          ¿Tu plata le gana a la inflación?
        </h2>
        <p className="mt-2 max-w-[46ch] text-bajada">Cargá lo que tenés, a mano o con el archivo de tu broker, y mirá cuánto ganaste de verdad: contra los precios y contra el dólar.</p>
        <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
          <Resultado etiqueta="Contra la inflación" valor={vsInflacion} />
          <Resultado etiqueta="Contra el dólar" valor={vsDolar} />
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <ButtonLink href="/cartera" variante="primario" flecha>
            Armar mi cartera
          </ButtonLink>
          <ButtonLink href="/alertas">Crear una alerta</ButtonLink>
        </div>
      </div>
      <figure>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[180px] w-full overflow-visible lg:h-[230px]" aria-hidden>
          {[0, 0.33, 0.66, 1].map((f) => (
            <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="var(--c-border)" vectorEffect="non-scaling-stroke" />
          ))}
          {SERIES.map((s) => (
            <path key={s.clave} d={camino(s.clave)} fill="none" stroke={s.color} strokeWidth={s.trazo} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[13px] text-text-2">
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            {[...SERIES].reverse().map((s) => (
              <span key={s.clave} className="inline-flex items-center gap-2">
                <span aria-hidden className="h-[3px] w-4" style={{ background: s.color }} />
                {s.nombre}
              </span>
            ))}
          </span>
          <span className="text-text-3">Cartera de ejemplo</span>
        </figcaption>
      </figure>
    </section>
  );
}

function Resultado({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <div>
      <dt className="text-[14px] text-text-2">{etiqueta}</dt>
      <dd className={valor >= 0 ? "text-cifra text-gain" : "text-cifra text-loss"}>{delta(valor, 1)}</dd>
    </div>
  );
}
