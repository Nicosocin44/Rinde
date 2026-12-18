import type { Metadata } from "next";
import { CalculadoraPlazoFijoDolares } from "@/components/modules/calculadoras/plazo-fijo-dolares";
import { TasasPorBanco } from "@/components/modules/calculadoras/tasas-por-banco";
import { TiposPlazoFijo } from "@/components/modules/calculadoras/tipos-plazo-fijo";
import { Preguntas } from "@/components/modules/preguntas";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerBancosEnDolares, obtenerPesos, obtenerPlazoFijoDolares } from "@/lib/data";
import { PLAZOS_DOLARES } from "@/lib/data/servicios/depositos";
import { FUENTES } from "@/lib/data/types";
import { nombreMes, porcentaje } from "@/lib/format";
import { preguntasPlazoFijoDolares } from "@/lib/preguntas/depositos";
import { mejorTasaPorPlazo } from "@/lib/preguntas/pesos";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Plazo fijo en dólares hoy: tasa y calculadora",
  description: "Cuánto pagan en promedio los bancos por un plazo fijo en dólares, cuánto ganás con tu monto y cuánto tiene que subir el dólar para empatar con uno en pesos.",
};

export default async function Page() {
  const [pf, p, b] = await Promise.all([obtenerPlazoFijoDolares(), obtenerPesos(), obtenerBancosEnDolares()]);
  const enDolares = b.ok ? b.data : [];
  const bancos = p.ok ? p.data.plazosFijos : [];
  const pesosPorPlazo = Object.fromEntries(([30, 60, 90, 180, 365] as const).flatMap((dias) => {
    const t = mejorTasaPorPlazo(bancos, dias);
    return t ? [[String(dias), t]] : [];
  }));
  return (
    <>
      <h1 className="mb-6 text-h2">¿Cuánto me da un plazo fijo en dólares?</h1>
      <TiposPlazoFijo actual="/calculadoras/plazo-fijo-dolares" />
      <CalculadoraPlazoFijoDolares promedio={pf.ok ? pf.data : null} pesosPorPlazo={pesosPorPlazo} />
      <SourceNote conFuente className="mt-8" fuentes={[FUENTES.bcra, FUENTES.argentinadatos]} actualizado={pf.ok ? pf.asOf : null} estado={pf.ok ? pf.status : "stale"} metodologia="/metodologia#plazo-fijo-dolares" />
      {enDolares.length > 1 && (
        <TasasPorBanco
          id="bancos-en-dolares"
          titulo="Cuánto paga cada banco en dólares"
          bajada="La TNA que publica cada banco para personas. No están todos: otros, como el Nación, la muestran en su página."
          plazos={PLAZOS_DOLARES}
          bancos={enDolares}
        />
      )}
      {pf.ok && pf.data.meses.length > 2 && (
        <section aria-labelledby="tasa-mes-a-mes" className="mt-12 lg:mt-16">
          <h2 id="tasa-mes-a-mes" className="text-h3">
            La tasa en dólares, mes a mes
          </h2>
          <p className="mt-2 mb-5 max-w-2xl text-chico text-text-2">La tasa promedio (TNA) que pagaron todos los bancos por los plazos fijos en dólares de cada mes.</p>
          <table className="w-full max-w-2xl text-[15px]">
            <thead>
              <tr className="border-b border-border text-label">
                <th scope="col" className="pb-3 text-left font-[inherit]">
                  Mes
                </th>
                <th scope="col" className="pb-3 pl-4 text-right font-[inherit]">
                  A 30 días
                </th>
                <th scope="col" className="pb-3 pl-4 text-right font-[inherit]">
                  A 60 días o más
                </th>
              </tr>
            </thead>
            <tbody>
              {pf.data.meses.map((m) => (
                <tr key={m.mes} className="border-b border-border">
                  <th scope="row" className="py-3 text-left font-normal first-letter:uppercase">
                    {nombreMes(`${m.mes}-01`)} {m.mes.slice(0, 4)}
                  </th>
                  <td className="tabular py-3 pl-4 text-right">{porcentaje(m.hasta59, 2)}</td>
                  <td className="tabular py-3 pl-4 text-right">{porcentaje(m.desde60, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <Preguntas id="preguntas-dolares" titulo="Antes de hacer uno en dólares" preguntas={preguntasPlazoFijoDolares(pf.ok ? pf.data : null)} />
    </>
  );
}
