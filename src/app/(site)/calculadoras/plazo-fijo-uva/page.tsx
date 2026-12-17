import type { Metadata } from "next";
import { CalculadoraPlazoFijoUva } from "@/components/modules/calculadoras/plazo-fijo-uva";
import { TasasPorBanco } from "@/components/modules/calculadoras/tasas-por-banco";
import { TiposPlazoFijo } from "@/components/modules/calculadoras/tipos-plazo-fijo";
import { Preguntas } from "@/components/modules/preguntas";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerBancosUva, obtenerMacro, obtenerPesos, obtenerUva } from "@/lib/data";
import { PLAZOS_UVA } from "@/lib/data/servicios/depositos";
import { FUENTES } from "@/lib/data/types";
import { preguntasPlazoFijoUva } from "@/lib/preguntas/depositos";
import { mejorTasaPorPlazo } from "@/lib/preguntas/pesos";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Plazo fijo UVA: simulador contra el común",
  description: "Poné el monto y los días y mirá cuánto cobrás con un plazo fijo UVA, cuánto con uno común y con qué inflación por mes los dos dan lo mismo. Con la UVA de hoy.",
};

export default async function Page() {
  const [uva, p, m, b] = await Promise.all([obtenerUva(), obtenerPesos(), obtenerMacro(), obtenerBancosUva()]);
  const enUva = b.ok ? b.data : [];
  const bancos = p.ok ? p.data.plazosFijos : [];
  const a30 = mejorTasaPorPlazo(bancos, 30);
  const tradicionalPorPlazo = Object.fromEntries(([90, 180, 365] as const).flatMap((dias) => {
    const t = mejorTasaPorPlazo(bancos, dias) ?? a30;
    return t ? [[String(dias), t]] : [];
  }));
  const rem = m.ok ? m.data.rem?.mensual.slice(-6) : null;
  const inflacionEsperada = rem?.length ? rem.reduce((a, r) => a + r.valor, 0) / rem.length : 0.02;
  return (
    <>
      <h1 className="mb-6 text-h2">Plazo fijo UVA o común: ¿cuál da más?</h1>
      <TiposPlazoFijo actual="/calculadoras/plazo-fijo-uva" />
      {uva.ok ? (
        <>
          <CalculadoraPlazoFijoUva hoy={uva.data.hoy} ultima={uva.data.ultima} inflacionEsperada={inflacionEsperada} tradicionalPorPlazo={tradicionalPorPlazo} />
          <SourceNote conFuente className="mt-8" fuentes={[FUENTES.bcra, FUENTES.argentinadatos]} actualizado={uva.asOf} estado={uva.status} metodologia="/metodologia#plazo-fijo-uva" />
          {enUva.length > 1 && (
            <TasasPorBanco
              id="bancos-en-uva"
              titulo="Cuánto paga cada banco por arriba de la inflación"
              bajada="El interés extra del UVA (TNA) que publica cada banco. No están todos. La última columna es la tasa fija (TNA) que paga si cortás antes un precancelable: cómo se aplica lo dice el contrato."
              plazos={PLAZOS_UVA}
              bancos={enUva}
              conCorte
            />
          )}
          <Preguntas id="preguntas-uva" titulo="Cómo funciona el UVA" preguntas={preguntasPlazoFijoUva(uva.data, m.ok ? m.data.inflacionMensual : [])} />
        </>
      ) : (
        <ErrorState titulo="No pudimos traer el valor de la UVA." detalle={uva.error} />
      )}
    </>
  );
}
