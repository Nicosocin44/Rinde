import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CreditosFotos, etiquetaTrimestre, fechasInforme, LogosPosiciones, MarcaInversor, montoUsd } from "@/components/modules/inversores/comun";
import { inversores, ultimo, type Inversor } from "@/lib/inversores/datos";
import { porcentaje } from "@/lib/format";

/** Los fondos con foco en Argentina, del que más tiene en acciones argentinas al que menos. */
export function conFocoEnArgentina(): Inversor[] {
  return inversores()
    .filter((i) => i.grupo === "argentina")
    .sort((a, b) => ultimo(b).argentina - ultimo(a).argentina);
}

/** Los grandes del mundo, del más grande al más chico. */
export function grandesDelMundo(): Inversor[] {
  return inversores()
    .filter((i) => i.grupo === "mundo")
    .sort((a, b) => ultimo(b).total - ultimo(a).total);
}

/** Una fila de la lista "Con foco en Argentina": cuánto tiene en acciones argentinas y qué parte de su cartera es. */
export function FilaInversor({ inversor: i, puesto }: { inversor: Inversor; puesto: number }) {
  const t = ultimo(i);
  return (
    <li className="border-b border-border">
      <Link href={`/mercados/inversores/${i.slug}`} className="-mx-2 grid grid-cols-[24px_auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-[14px] px-2 py-3 hover:bg-surface-2 md:grid-cols-[24px_auto_minmax(0,1fr)_120px_170px_150px]">
        <span className="tabular text-chico text-text-3">{puesto}</span>
        <MarcaInversor inversor={i} />
        <span className="min-w-0">
          <span className="block truncate text-[16px] font-semibold">{i.nombre}</span>
          <span className="block truncate text-chico text-text-2">{[i.persona, i.ciudad, etiquetaTrimestre(t.periodo)].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="tabular text-right text-[16px] font-semibold">{montoUsd(t.argentina)}</span>
        <span className="tabular col-start-3 text-chico whitespace-nowrap text-text-2 md:col-start-auto md:text-right md:text-[15px]">{porcentaje(t.argentina / t.total, 1)} de su cartera</span>
        <span className="hidden justify-end md:flex">
          <LogosPosiciones posiciones={[...t.posicionesArgentinas].sort((a, b) => b.valor - a.valor)} />
        </span>
      </Link>
    </li>
  );
}

/** Una tarjeta de "Los grandes del mundo": quién es, cuánto maneja y sus primeras posiciones. */
export function TarjetaInversor({ inversor: i }: { inversor: Inversor }) {
  const t = ultimo(i);
  // Si es una persona, su nombre arriba y el fondo abajo; si es solo un fondo ("Fundado por…"), al revés.
  const persona = i.persona && !i.persona.startsWith("Fundado");
  return (
    <li>
      <Link href={`/mercados/inversores/${i.slug}`} className="presionable flex h-full flex-col gap-4 rounded-(--radius-card) border border-border bg-surface p-4 hover:border-border-strong">
        <span className="flex items-center gap-3">
          <MarcaInversor inversor={i} />
          <span className="min-w-0">
            <span className="block truncate text-[16px] font-semibold">{persona ? i.persona : i.nombre}</span>
            <span className="block truncate text-chico text-text-2">{persona ? i.nombre : i.persona}</span>
          </span>
        </span>
        <span className="flex items-end justify-between gap-3">
          <span className="flex flex-col">
            <span className="tabular text-[22px] leading-tight font-bold tracking-[-0.02em]">{montoUsd(t.total)}</span>
            <span className="text-micro text-text-2">{fechasInforme(t).split(" · ")[0]}</span>
          </span>
          <LogosPosiciones posiciones={t.posiciones} />
        </span>
      </Link>
    </li>
  );
}

/**
 * Al pie de CEDEARs ("mundo") y de Acciones ("argentina"): los primeros tres inversores y el link a todos. Así se llega a
 * Inversores sin que sea una solapa más.
 */
export function InversoresDestacados({ grupo }: { grupo: "argentina" | "mundo" }) {
  const todos = inversores().length;
  const lista = (grupo === "argentina" ? conFocoEnArgentina() : grandesDelMundo()).slice(0, 3);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="inversores" className="mt-12 flex flex-col gap-5 lg:mt-16">
      <div className="flex flex-col gap-1">
        <h2 id="inversores" className="text-h3">
          {grupo === "argentina" ? "Los fondos con más acciones argentinas" : "Qué tienen los grandes inversores"}
        </h2>
        <p className="max-w-2xl text-chico text-text-2">
          {grupo === "argentina"
            ? "Cuánto tiene cada uno en acciones argentinas que cotizan en EE.UU., según su último informe a la SEC."
            : "Las carteras de Buffett, Dalio y otros grandes inversores, según su último informe a la SEC. Muchas de esas acciones se compran acá como CEDEARs."}
        </p>
      </div>
      {grupo === "argentina" ? (
        <ol className="flex flex-col border-t border-border">
          {lista.map((i, k) => (
            <FilaInversor key={i.slug} inversor={i} puesto={k + 1} />
          ))}
        </ol>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((i) => (
            <TarjetaInversor key={i.slug} inversor={i} />
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2">
        <Link href="/mercados/inversores" className="inline-flex items-center gap-1 self-start text-chico font-medium text-accent hover:underline">
          Ver los {todos} inversores y qué compraron
          <ArrowRight aria-hidden className="size-4" />
        </Link>
        <p className="max-w-3xl text-micro text-text-3">Es información pública, no una recomendación de inversión.</p>
        <CreditosFotos inversores={lista} />
      </div>
    </section>
  );
}
