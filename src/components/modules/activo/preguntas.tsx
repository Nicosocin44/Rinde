import { Suspense } from "react";
import { Preguntas, Respuesta } from "@/components/modules/preguntas";
import { preguntaDividendo, preguntasCedear, ultimoDividendo } from "@/lib/activos/preguntas";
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
    <Preguntas id="preguntas-cedear" titulo={`Cómo funciona el CEDEAR de ${nombre}`} preguntas={preguntas}>
      {ratio && a.sector !== "ETF" && (
        // Los balances llegan después: va última para no mover a las demás.
        <Suspense fallback={null}>
          <Dividendo a={a} ratio={ratio} />
        </Suspense>
      )}
    </Preguntas>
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
