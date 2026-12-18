import type { Metadata } from "next";
import { Respuesta } from "@/components/modules/pesos/respuesta";
import { TablaOpciones } from "@/components/modules/pesos/tablas";
import { Preguntas } from "@/components/modules/preguntas";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { gananciaPeriodo } from "@/lib/calculos";
import { obtenerPesos } from "@/lib/data";
import { FUENTES } from "@/lib/data/types";
import { billeterasDeApps } from "@/lib/rankings/pesos";
import { pesos, pesosCompacto } from "@/lib/format";
import { preguntasBilleteras } from "@/lib/preguntas/pesos";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Billeteras virtuales: cuál rinde más hoy",
  description: "Cuánto pagan hoy Mercado Pago, Ualá, Naranja X, Brubank, Belo y las demás cuentas remuneradas: tasa, tope y condiciones, de mayor a menor.",
};

export default async function Billeteras() {
  const r = await obtenerPesos();
  if (!r.ok) return <ErrorState titulo="No pudimos traer las tasas." detalle={r.error} />;
  // Billeteras y cuentas, más los fondos que pagan las apps (Mercado Pago, Ualá…): así rinde la plata ahí adentro.
  const deApps = billeterasDeApps(r.data.fondos, r.data.opciones);
  const opciones = [...r.data.opciones.filter((o) => (o.tipo === "billetera" || o.tipo === "cuenta") && !o.condicionEspecial), ...deApps].sort((a, b) => b.tna - a.tna);
  const mejor = opciones[0];
  return (
    <>
      <Respuesta
        etiqueta="La billetera que más paga hoy"
        fraccion={mejor?.tna ?? null}
        titulo={mejor ? `${mejor.nombre}${mejor.detalle ? ` · ${mejor.detalle.toLowerCase()}` : ""}` : "Sin datos"}
        contexto={
          mejor && (
            <>
              Con $ 1.000.000 ganás {pesos(gananciaPeriodo(Math.min(1_000_000, mejor.tope ?? Infinity), mejor.tea, 30).toNumber())} por mes
              {mejor.tope ? `; la tasa vale hasta ${pesosCompacto(mejor.tope)}` : ", sin tope"}. Ojo con los topes: arriba de ese monto, el resto no rinde o rinde menos.
            </>
          )
        }
      />
      <TablaOpciones opciones={opciones} etiqueta="Billeteras y cuentas remuneradas" />
      <SourceNote conFuente className="mt-6" fuentes={[FUENTES.argentinadatos, FUENTES.cnv]} actualizado={r.data.estados.cuentas.asOf} estado="close" metodologia="/metodologia#tasas">
        <span aria-hidden>·</span>
        <span>Las apps que pagan con un fondo money market muestran la tasa de ese fondo</span>
      </SourceNote>
      <Preguntas id="preguntas-billeteras" titulo="Antes de elegir una billetera" preguntas={preguntasBilleteras(opciones)} />
    </>
  );
}
