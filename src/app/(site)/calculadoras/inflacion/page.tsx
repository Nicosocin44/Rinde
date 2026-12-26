import type { Metadata } from "next";
import { CalculadoraInflacion } from "@/components/modules/calculadoras/inflacion";
import { TituloCalculadora } from "@/components/modules/calculadoras/titulo";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerMacro } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { mesAnio } from "@/lib/format";

export const revalidate = 43200;

export async function generateMetadata(): Promise<Metadata> {
  // El último mes publicado va en la descripción: es estable (cambia una vez por mes) y dice que la cuenta está al día.
  const m = await obtenerMacro();
  const ultimo = m.ok ? m.data.inflacionMensual.at(-1)?.fecha : undefined;
  return {
    title: "Calculadora de inflación: cuánto valen hoy tus pesos",
    description: `¿Cuánto serían hoy $ 10.000 de 2017 o $ 700.000 de 2021? Poné el monto y la fecha y mirá cuánto valen hoy, con el IPC del INDEC${ultimo ? ` hasta ${mesAnio(ultimo)}` : ""}.`,
  };
}

export default async function Page() {
  const m = await obtenerMacro();
  if (!m.ok || m.data.inflacionMensual.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <TituloCalculadora corto="Inflación">¿Cuánto valen hoy mis pesos de antes?</TituloCalculadora>
        <ErrorState titulo="No pudimos traer la inflación." />
      </div>
    );
  }
  return (
    <>
      <CalculadoraInflacion serie={m.data.inflacionMensual} />
      <SourceNote className="mt-6" fuentes={[FUENTES.argentinadatos]} actualizado={m.data.inflacionMensual.at(-1)?.fecha} estado="close" metodologia="/metodologia#inflacion">
        <span aria-hidden>·</span>
        <span>IPC nacional, INDEC</span>
      </SourceNote>
    </>
  );
}
