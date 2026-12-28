import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CifraGrande } from "@/components/ui/cifra-grande";

/** De qué color es la capa que cuenta la historia en el gráfico: lo que se gana, en verde; lo que suben los precios, en rojo. */
type Serie = "gana" | "precios";

const COLOR_SERIE: Record<Serie, string> = { gana: "var(--c-gain)", precios: "color-mix(in oklab, var(--c-loss) 78%, var(--c-bg))" };

/** La tarjeta de la respuesta: el tablero de la pizarra (DISENO §3), igual en todas las calculadoras y en los dos temas. */
export const TARJETA_RESPUESTA = "pizarra flex flex-col rounded-(--radius-panel) bg-bg p-5 sm:p-7";

/**
 * El marco de cada calculadora: la pregunta, la cuenta escrita como frase y, al lado (abajo en el celular), la respuesta
 * en una tarjeta. Todo eso entra en la primera pantalla. Después, lo que la explica.
 */
export function MarcoCalculadora({ titulo, serie = "gana", ancla, frase, respuesta, children }: { titulo: ReactNode; serie?: Serie; ancla: string; frase: ReactNode; respuesta: ReactNode; children?: ReactNode }) {
  return (
    <div style={{ "--serie": COLOR_SERIE[serie] } as CSSProperties}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-stretch lg:gap-16 xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)] xl:gap-20">
        <div className="flex flex-col gap-4 lg:gap-7">
          {titulo}
          {frase}
        </div>
        {respuesta}
      </div>
      {children && <div className="mt-10 lg:mt-14">{children}</div>}
      <p className="mt-8 flex flex-wrap gap-x-4 gap-y-1 text-chico text-text-3">
        <span>Es una simulación con los números que elegiste, no una promesa de rendimiento ni una recomendación.</span>
        <Link href={`/metodologia#${ancla}`} className="text-text-2 underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-text">
          Ver la fórmula
        </Link>
      </p>
    </div>
  );
}

/** Sin verde ni rojo: el rótulo ya dice si ganás o perdés, y la cifra de arriba queda como única protagonista. */
export type Dato = { k: string; v: ReactNode };

/** La respuesta: una cifra protagonista y, abajo, dos o tres datos que la completan. */
export function Respuesta({
  etiqueta,
  cifra,
  moneda = "ARS",
  nota,
  datos,
  children,
}: {
  etiqueta: ReactNode;
  /** Un monto, o la cifra ya armada (un porcentaje). */
  cifra: number | ReactNode;
  moneda?: "ARS" | "USD";
  nota?: ReactNode;
  datos: Dato[];
  /** Compartir. */
  children?: ReactNode;
}) {
  return (
    <section aria-label="Resultado" className={TARJETA_RESPUESTA}>
      <div aria-live="polite" aria-atomic="true">
        <p className="font-display text-[17px] leading-[23px] font-semibold tracking-[-0.01em]">{etiqueta}</p>
        <div className="mt-2.5">{typeof cifra === "number" ? <CifraGrande valor={cifra} moneda={moneda} maximo={80} /> : cifra}</div>
        {nota && <p className="mt-3 text-[15px] leading-[21px] font-medium text-pretty">{nota}</p>}
      </div>
      <dl className="mt-5 lg:mt-auto lg:pt-8">
        {datos.map((x) => (
          <div key={x.k} className="flex items-baseline justify-between gap-4 border-t border-border py-2.5">
            <dt className="text-chico text-text-2">{x.k}</dt>
            <dd className="tabular shrink-0 font-display text-[17px] font-bold tracking-[-0.015em]">{x.v}</dd>
          </div>
        ))}
      </dl>
      {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
    </section>
  );
}
