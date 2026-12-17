import type { Metadata } from "next";
import Link from "next/link";
import { PagosBonos } from "@/components/modules/bonos/pagos";
import { Preguntas } from "@/components/modules/preguntas";
import { ErrorState } from "@/components/ui/estados";
import { fechasDePago, gruposDePago, preguntasPagos } from "@/lib/bonos/pagos";
import { diasEntre, hoyAR } from "@/lib/calculos";
import { obtenerFeriados } from "@/lib/data";
import { diaYMes, dolares, fechaLarga, numero } from "@/lib/format";

export const revalidate = 3600;

/** El anexo del decreto con las condiciones de los Bonares (cuotas, tasas y base de cálculo). Leído el 17/12/2026. */
const DECRETO = "https://servicios.infoleg.gob.ar/infolegInternet/anexos/340000-344999/341150/dec676-4.pdf";

async function cargar() {
  const hoy = hoyAR();
  const fechas = fechasDePago(hoy, await obtenerFeriados());
  const grupos = gruposDePago(fechas);
  const al30 = grupos.find((g) => g.bonos.some((b) => b.ticker === "AL30"))?.pagos[0] ?? null;
  return { hoy, fechas, grupos, al30 };
}

export async function generateMetadata(): Promise<Metadata> {
  const { fechas, al30 } = await cargar();
  const f = fechas[0];
  if (!f) return { title: "Cuánto pagan los bonos en dólares" };
  return {
    title: `Cuánto pagan los bonos en ${diaYMes(f.fecha, true)}: AL30 y más`,
    description: `El ${diaYMes(f.fecha)} pagan los Bonares y Globales.${al30 ? ` AL30 y GD30: ${dolares(al30.interes + al30.capital, 2)} cada 100 nominales.` : ""} Poné cuántos tenés y mirá cuánto cobrás, con el interés y el capital.`,
  };
}

/** Mercados → Bonos → Pagos: cuándo paga cada bono en dólares y cuánto cobrás con tus nominales. */
export default async function PagosPage() {
  const { hoy, fechas, grupos, al30 } = await cargar();
  const f = fechas[0];
  if (!f) return <ErrorState titulo="No quedan pagos por mostrar." detalle="Los bonos del canje 2020 ya terminaron de pagar." />;
  const faltan = diasEntre(hoy, f.cobro);
  return (
    <>
      <h1 className="text-h2 text-balance">¿Cuánto pagan los bonos en {diaYMes(f.fecha, true)}?</h1>
      <section className="mt-8 mb-12 flex flex-col gap-3 lg:mb-16">
        <p className="text-label">Próximo pago de los bonos en dólares</p>
        <p className="text-hero">{diaYMes(f.fecha)}</p>
        <p className="text-[17px] font-medium">
          {f.cobro === f.fecha ? "" : `No es día hábil: se cobra el ${fechaLarga(f.cobro).toLowerCase()}. `}
          {faltan > 1 ? `Faltan ${faltan} días.` : faltan === 1 ? "Es mañana." : "Es hoy."}
        </p>
        {al30 && (
          <p className="max-w-xl text-text-2">
            El AL30 y el GD30 pagan {dolares(al30.interes + al30.capital, 2)} cada 100 nominales: {numero(al30.interes, 2)} de interés y {numero(al30.capital, 2)} de capital.
          </p>
        )}
      </section>
      <PagosBonos fechas={fechas} grupos={grupos} />
      <p className="mt-6 max-w-2xl text-micro">
        Son los Bonares (ley argentina) y los Globales (ley Nueva York) del canje de 2020, según sus{" "}
        <a href={DECRETO} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text-2">
          condiciones de emisión
        </a>{" "}
        (Decreto 676/2020), si el Tesoro cumple con todos los pagos. No incluye comisiones ni impuestos. No es una recomendación.
      </p>
      <Preguntas id="preguntas-pagos" titulo="Cómo pagan los bonos" preguntas={preguntasPagos(f, grupos)} />
      <p className="mt-10 text-text-2">
        ¿Todavía no tenés?{" "}
        <Link href="/mercados/bonos" className="font-medium text-accent hover:underline">
          Mirá el precio y la TIR de cada bono en dólares
        </Link>
      </p>
    </>
  );
}
