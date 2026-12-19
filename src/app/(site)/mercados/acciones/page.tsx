import type { Metadata } from "next";
import { RankingBrokers } from "@/components/modules/brokers/ranking-brokers";
import { IndiceFichas } from "@/components/modules/mercados/indice-fichas";
import { TablaAcciones } from "@/components/modules/mercados/mercados";
import { MervalHoy } from "@/components/modules/mercados/indices";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerMercados, obtenerMerval, obtenerVariacionesPeriodo } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { indiceAcciones } from "@/lib/fichas-del-sitio";

export const revalidate = 30;
export const metadata: Metadata = { title: "Acciones argentinas hoy: Merval, panel líder y general", description: "El Merval de hoy, y el precio, la variación y el volumen de las acciones argentinas del panel líder y del general. Y qué broker cobra menos por comprarlas." };

export default async function Acciones() {
  const [r, merval] = await Promise.all([obtenerMercados(), obtenerMerval().catch(() => null)]);
  if (!r.ok) return <ErrorState titulo="No pudimos traer las acciones." detalle={r.error} />;
  const porVolumen = [...r.data.acciones].sort((a, b) => b.volumen - a.volumen);
  const variaciones = await obtenerVariacionesPeriodo("accion", porVolumen.map((x) => ({ ticker: x.ticker, precio: x.precio })));
  return (
    <>
      <MervalHoy merval={merval} />
      <TablaAcciones acciones={r.data.acciones} variaciones={variaciones} />
      <SourceNote conFuente className="mt-6" fuentes={[FUENTES.data912, FUENTES.yahoo]} actualizado={r.asOf} estado={r.status} metodologia="/metodologia#cedears" />
      <IndiceFichas titulo="Acciones de la A a la Z" fichas={indiceAcciones(r.data.acciones)} />
      <RankingBrokers clase="acciones" titulo="Dónde comprar acciones" />
    </>
  );
}
