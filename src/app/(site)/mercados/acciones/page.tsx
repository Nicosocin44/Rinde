import type { Metadata } from "next";
import { RankingBrokers } from "@/components/modules/brokers/ranking-brokers";
import { IndiceFichas } from "@/components/modules/mercados/indice-fichas";
import { TablaAcciones } from "@/components/modules/mercados/mercados";
import { MervalHoy } from "@/components/modules/mercados/indices";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerMercados, obtenerMerval } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { indiceAcciones } from "@/lib/fichas-del-sitio";

export const revalidate = 30;
export const metadata: Metadata = { title: "Acciones argentinas hoy: Merval, panel líder y general", description: "El Merval de hoy, y el precio, la variación y el volumen de las acciones argentinas del panel líder y del general. Y qué broker cobra menos por comprarlas." };

export default async function Acciones() {
  const [r, merval] = await Promise.all([obtenerMercados(), obtenerMerval().catch(() => null)]);
  if (!r.ok) return <ErrorState titulo="No pudimos traer las acciones." detalle={r.error} />;
  return (
    <>
      <MervalHoy merval={merval} />
      <TablaAcciones acciones={r.data.acciones} />
      <SourceNote conFuente className="mt-6" fuentes={[FUENTES.data912]} actualizado={r.asOf} estado={r.status} />
      <IndiceFichas titulo="Acciones de la A a la Z" fichas={indiceAcciones(r.data.acciones)} />
      <RankingBrokers clase="acciones" titulo="Dónde comprar acciones" />
    </>
  );
}
