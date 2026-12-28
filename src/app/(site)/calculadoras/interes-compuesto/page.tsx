import type { Metadata } from "next";
import { InteresCompuesto } from "@/components/modules/calculadoras/interes-compuesto";
import { SourceNote } from "@/components/ui/frescura";
import { COMPUESTO_SIN_DATO } from "@/lib/calculadoras/cuentas";
import { obtenerMacro, obtenerPesos } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { mejoresDelDia } from "@/lib/rankings/pesos";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Calculadora de interés compuesto", description: "Cuánto juntás con un capital inicial y aportes mensuales, en pesos o en dólares, y cuánto es eso descontada la inflación." };

export default async function Page() {
  const [p, m] = await Promise.all([obtenerPesos(), obtenerMacro()]);
  const mejor = p.ok ? mejoresDelDia(p.data.opciones).liquida : null;
  return (
    <>
      <InteresCompuesto teaSugerida={mejor?.tea ?? COMPUESTO_SIN_DATO.tea} inflacionSugerida={(m.ok && m.data.rem?.proximos12m) || COMPUESTO_SIN_DATO.inflacion} />
      <SourceNote className="mt-8" fuentes={[FUENTES.argentinadatos, FUENTES.cnv, FUENTES.bcra]} actualizado={p.ok ? p.asOf : null} estado={p.ok ? p.status : "stale"} metodologia="/metodologia#interes-compuesto">
        <span aria-hidden>·</span>
        <span>Valores sugeridos en pesos: {mejor ? `mejor TEA sin plazo (${mejor.nombre})` : "sin datos del día"} e inflación esperada del REM</span>
      </SourceNote>
    </>
  );
}
