import { Suspense } from "react";
import { preguntaDividendo, preguntasCedear, ultimoDividendo, type Pregunta } from "@/lib/activos/preguntas";
import type { RatioCedear } from "@/lib/activos/ratio";
import { obtenerBalances } from "@/lib/data";
import type { FichaActivo } from "@/lib/data/servicios/activo";

/** Cómo funciona un CEDEAR, en cuatro preguntas con los números de hoy. */
export function PreguntasCedear({ a, nombre, ratio }: { a: FichaActivo; nombre: string; ratio: RatioCedear | null }) {
  const preguntas = preguntasCedear({
    ticker: a.ticker,
    precio: a.precio,
    ratio,
    accionUsd: a.subyacente?.precio ?? null,
    ccl: a.cclImplicito,
    conEspecieD: a.precioUsd !== null,
  });
  return (
    <section aria-labelledby="preguntas-cedear" className="mt-12 lg:mt-16">
      <h2 id="preguntas-cedear" className="mb-4 text-h3">
        Cómo funciona el CEDEAR de {nombre}
      </h2>
      <div className="grid gap-x-14 sm:grid-cols-2">
        {preguntas.map((p) => (
          <Respuesta key={p.pregunta} {...p} />
        ))}
        {ratio && a.sector !== "ETF" && (
          // Los balances llegan después: va última para no mover a las demás.
          <Suspense fallback={null}>
            <Dividendo a={a} ratio={ratio} />
          </Suspense>
        )}
      </div>
    </section>
  );
}

async function Dividendo({ a, ratio }: { a: FichaActivo; ratio: RatioCedear }) {
  const r = await obtenerBalances(a.ticker, a.tipo, a.sector);
  const b = r.ok ? r.data.resumen : null;
  // Solo empresas de EE.UU. que informan en dólares: en los ADR, el dividendo del balance es por acción local.
  if (!b || b.moneda !== "USD" || !b.formularioAnual.startsWith("10-K")) return null;
  const ultimo = ultimoDividendo(b.trimestral);
  return ultimo && <Respuesta {...preguntaDividendo(a.ticker, ultimo, ratio)} />;
}

export function Respuesta({ pregunta, respuesta }: Pregunta) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-border py-4">
      <h3 className="text-[15px] font-medium">{pregunta}</h3>
      <p className="tabular max-w-[60ch] text-chico text-pretty text-text-2">{respuesta}</p>
    </div>
  );
}
