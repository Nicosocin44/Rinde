import type { Metadata } from "next";
import { RankingBrokers } from "@/components/modules/brokers/ranking-brokers";
import { DolarImplicito } from "@/components/modules/mercados/dolar-implicito";
import { IndicesEEUU } from "@/components/modules/mercados/indices";
import { IndiceFichas } from "@/components/modules/mercados/indice-fichas";
import { TablaCedears } from "@/components/modules/mercados/mercados";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerCotizaciones, obtenerMercados, obtenerRecorridosEEUU, obtenerVariacionesPeriodo } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { indiceCedears } from "@/lib/fichas-del-sitio";

export const revalidate = 30;
export const metadata: Metadata = { title: "CEDEARs hoy: precios en pesos y en dólares", description: "El precio de hoy de los CEDEARs en pesos y en dólares, con la variación del día, el volumen y el dólar implícito de cada uno. Y qué broker cobra menos por comprarlos." };

export default async function Cedears() {
  const [r, c, recorridos] = await Promise.all([obtenerMercados(), obtenerCotizaciones(), obtenerRecorridosEEUU().catch(() => ({}))]);
  if (!r.ok) return <ErrorState titulo="No pudimos traer los CEDEARs." detalle={r.error} />;
  // Mes y año: en pesos, como la variación del día. Se piden primero los de más volumen, que son los que se ven.
  const porVolumen = [...r.data.cedears].sort((a, b) => b.volumenArs - a.volumenArs);
  const variaciones = await obtenerVariacionesPeriodo("cedear", porVolumen.map((x) => ({ ticker: x.ticker, precio: x.precioArs })));
  const mep = c.ok ? (c.data.find((x) => x.id === "mep")?.venta ?? null) : null;
  return (
    <>
      <IndicesEEUU indices={r.data.indices ?? []} recorridos={recorridos} />
      {/* El dólar implícito casi siempre es igual al MEP: una línea arriba de la tabla, o un aviso si se separa 2 % o más. */}
      <DolarImplicito implicito={r.data.mepPromedio} mep={mep} />
      <TablaCedears cedears={r.data.cedears} variaciones={variaciones} />
      <SourceNote conFuente className="mt-6" fuentes={[FUENTES.data912, FUENTES.yahoo]} actualizado={r.asOf} estado={r.status} metodologia="/metodologia#cedears" />
      <IndiceFichas titulo="CEDEARs de la A a la Z" fichas={indiceCedears(r.data.cedears)} />
      <RankingBrokers clase="acciones" titulo="Dónde comprar CEDEARs" />
    </>
  );
}
