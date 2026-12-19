import type { Metadata } from "next";
import { RefrescoEnVivo } from "@/components/shell/refresco-en-vivo";
import { Suspense } from "react";
import { RankingBrokers } from "@/components/modules/brokers/ranking-brokers";
import { Lecaps } from "@/components/modules/pesos/lecaps";
import { Excluidos } from "@/components/modules/pesos/excluidos";
import { Respuesta } from "@/components/modules/pesos/respuesta";
import { Preguntas } from "@/components/modules/preguntas";
import { ErrorState, Skeleton } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { obtenerPesos } from "@/lib/data";
import { curvaLecapsAnterior } from "@/lib/data/servicios/pesos";
import { FUENTES } from "@/lib/data/types";
import { porcentaje } from "@/lib/format";
import { preguntasLecaps } from "@/lib/preguntas/pesos";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "LECAPs hoy: tasas, calculadora y dónde comprar",
  description: "Cuánto rinde hoy cada LECAP y BONCAP (TNA, TEA y TEM), cuánto cobrás al vencimiento con tu monto y qué broker cobra menos por comprarlas.",
};

export default async function LecapsPage() {
  const r = await obtenerPesos();
  if (!r.ok) return <ErrorState titulo="No pudimos traer las letras." detalle={r.error} />;
  const curva = r.data.curva;
  const enCurva = curva.letras.filter((l) => l.enCurva);
  if (enCurva.length === 0) return <ErrorState titulo="No hay letras con precio hoy." detalle="Puede ser feriado o la fuente no respondió. Volvé más tarde." />;
  const min = Math.min(...enCurva.map((l) => l.tea));
  const max = Math.max(...enCurva.map((l) => l.tea));
  const corta = enCurva[0]!;
  const larga = enCurva[enCurva.length - 1]!;
  // La foto de hace una semana es un archivo del repo: si algo falla, la curva va sin comparación.
  const anterior = await curvaLecapsAnterior(curva).catch(() => null);
  const excluidas = (r.excluded ?? []).filter((e) => /^[ST]\d{2}[A-Z]\d$/.test(e.id));

  return (
    <>
      <RefrescoEnVivo />
      <Respuesta
        etiqueta="La curva hoy"
        fraccion={max}
        sufijo="TEA"
        titulo={`Rinden entre ${porcentaje(min, 1)} y ${porcentaje(max, 1)} TEA.`}
        contexto={
          <>
            {larga.tea > corta.tea ? "A más plazo, más tasa" : "Hoy los plazos cortos pagan más que los largos"}: {corta.ticker} vence en {corta.dias} días y {larga.ticker} en {larga.dias}. Son letras del Tesoro a tasa fija: sabés
            hoy cuánto cobrás al vencimiento.
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-[360px] w-full rounded-(--radius-card)" />}>
        <Lecaps curva={curva} anterior={anterior} />
      </Suspense>
      <SourceNote conFuente className="mt-6" fuentes={[FUENTES.data912, FUENTES.argentinadatos]} actualizado={r.asOf} estado={r.status} metodologia="/metodologia#lecaps">
        <span aria-hidden>·</span>
        <span>Días contados desde la liquidación en 24 h</span>
      </SourceNote>
      <Preguntas id="preguntas-lecaps" titulo="Cómo funcionan las LECAPs" preguntas={preguntasLecaps(curva.letras, r.data.plazosFijos)} />
      {/* Cuánto cobra cada broker por comprar letras (punto 32). Cocos y SBS las cobran anual: el orden cambia con el plazo. */}
      <RankingBrokers clase="letras" titulo="Dónde comprar LECAPs" />
      <div className="mt-10">
        <Excluidos excluidos={excluidas} que="letras" />
      </div>
    </>
  );
}
