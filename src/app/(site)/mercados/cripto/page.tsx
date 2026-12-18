import type { Metadata } from "next";
import { VistaCripto } from "@/components/modules/mercados/mercados";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerCripto } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "Criptomonedas hoy: precio en pesos y dónde comprar",
  description: "Cotización de Bitcoin, Ethereum, USDT y USDC hoy en pesos y en dólares, y en qué exchange sale más barata cada una, con las comisiones incluidas.",
};

export default async function CriptoPage() {
  const r = await obtenerCripto();
  if (!r.ok) return <ErrorState titulo="No pudimos traer las cotizaciones cripto." detalle={r.error} />;
  return (
    <>
      <VistaCripto criptos={r.data} />
      <SourceNote conFuente className="mt-6" fuentes={[FUENTES.criptoya]} actualizado={r.asOf} estado={r.status} metodologia="/metodologia#dolar" />
    </>
  );
}
