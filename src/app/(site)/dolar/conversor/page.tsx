import type { Metadata } from "next";
import { Conversor } from "@/components/modules/dolar/conversor";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerCotizaciones } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "Conversor de pesos a dólares: cuántos comprás hoy",
  description: "Cuántos dólares podés comprar hoy con $ 100.000, $ 500.000, 1 millón o 2 millones de pesos, al oficial, al MEP y al blue. Y cuántos pesos son tus dólares.",
};

export default async function ConversorPage() {
  const r = await obtenerCotizaciones();
  if (!r.ok) return <ErrorState titulo="No pudimos traer las cotizaciones." detalle={r.error} />;
  return (
    <>
      <Conversor cotizaciones={r.data} />
      <SourceNote className="mt-6" fuentes={[FUENTES.dolarapi]} actualizado={r.asOf} estado={r.status} />
    </>
  );
}
