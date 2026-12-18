import type { Metadata } from "next";
import { CalculadoraPlazoFijo } from "@/components/modules/calculadoras/plazo-fijo";
import { TiposPlazoFijo } from "@/components/modules/calculadoras/tipos-plazo-fijo";
import { Preguntas } from "@/components/modules/preguntas";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerMacro, obtenerPesos } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { preguntasCalculadoraPlazoFijo } from "@/lib/preguntas/pesos";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Calculadora de plazo fijo: simulá cuánto te da",
  description: "Simulador de plazo fijo en pesos: poné el monto, la tasa y los días, y mirá cuánto cobrás al vencimiento y si le ganás a la inflación esperada.",
};

export default async function Page() {
  const [p, m] = await Promise.all([obtenerPesos(), obtenerMacro()]);
  const mejor = p.ok ? p.data.plazosFijos[0] : null;
  const rem = m.ok ? m.data.rem?.mensual.slice(-6) : null;
  const inflacionMensual = rem?.length ? rem.reduce((a, r) => a + r.valor, 0) / rem.length : 0.02;
  const tna = mejor?.porPlazo[30];
  return (
    <>
      <h1 className="mb-6 text-h2">¿Cuánto me da un plazo fijo?</h1>
      <TiposPlazoFijo actual="/calculadoras/plazo-fijo" />
      <CalculadoraPlazoFijo tnaSugerida={tna ?? 0.22} bancoSugerido={mejor?.banco ?? "—"} inflacionMensual={inflacionMensual} />
      <SourceNote conFuente className="mt-8" fuentes={[FUENTES.argentinadatos, FUENTES.bcra]} actualizado={p.ok ? p.asOf : null} estado={p.ok ? p.status : "stale"} metodologia="/metodologia#plazo-fijo" />
      {mejor && tna && <Preguntas id="preguntas-calculadora" titulo="La cuenta del plazo fijo" preguntas={preguntasCalculadoraPlazoFijo(tna, mejor.banco)} />}
    </>
  );
}
