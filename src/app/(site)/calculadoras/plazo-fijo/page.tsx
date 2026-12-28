import type { Metadata } from "next";
import { CalculadoraPlazoFijo } from "@/components/modules/calculadoras/plazo-fijo";
import { SourceNote } from "@/components/ui/frescura";
import { inflacionEsperada, TNA_SIN_DATO } from "@/lib/calculadoras/cuentas";
import { obtenerMacro, obtenerPesos } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Calculadora de plazo fijo: simulá cuánto te da",
  description: "Simulador de plazo fijo en pesos: poné el monto, la tasa y los días, y mirá cuánto cobrás al vencimiento y si le ganás a la inflación esperada.",
};

export default async function Page() {
  const [p, m] = await Promise.all([obtenerPesos(), obtenerMacro()]);
  const mejor = p.ok ? p.data.plazosFijos[0] : null;
  return (
    <>
      <CalculadoraPlazoFijo tnaSugerida={mejor?.porPlazo[30] ?? TNA_SIN_DATO} bancoSugerido={mejor?.porPlazo[30] ? mejor.banco : null} inflacionMensual={inflacionEsperada(m.ok ? m.data.rem?.mensual : null)} />
      <SourceNote className="mt-8" fuentes={[FUENTES.argentinadatos, FUENTES.bcra]} actualizado={p.ok ? p.asOf : null} estado={p.ok ? p.status : "stale"} metodologia="/metodologia#plazo-fijo" />
    </>
  );
}
