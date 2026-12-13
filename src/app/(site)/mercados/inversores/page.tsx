import type { Metadata } from "next";
import { AvisoInversores, CreditosFotos } from "@/components/modules/inversores/comun";
import { conFocoEnArgentina, FilaInversor, grandesDelMundo, TarjetaInversor } from "@/components/modules/inversores/destacados";
import { EncabezadoHerramienta } from "@/components/modules/mercados/encabezado-herramienta";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Grandes inversores: qué tienen y qué compraron",
  description: "Las carteras de los fondos con más acciones argentinas y de los inversores más conocidos (Buffett, Dalio, Cathie Wood…), con sus últimas compras y ventas, según sus informes a la SEC.",
};

export default function Inversores() {
  const foco = conFocoEnArgentina();
  const mundo = grandesDelMundo();

  return (
    <div className="flex flex-col gap-14 lg:gap-20">
      <EncabezadoHerramienta titulo="Grandes inversores" bajada="Qué tienen los fondos con más acciones argentinas y los inversores más conocidos del mundo, y qué compraron y vendieron, según sus informes a la SEC." />

      <section aria-labelledby="foco" className="-mt-6 flex flex-col gap-4 lg:-mt-10">
        <div className="flex flex-col gap-1">
          <h2 id="foco" className="text-h3">
            Con foco en Argentina
          </h2>
          <p className="text-chico text-text-2">Ordenados por cuánto tienen en acciones argentinas.</p>
        </div>
        <ol className="flex flex-col border-t border-border">
          {foco.map((i, k) => (
            <FilaInversor key={i.slug} inversor={i} puesto={k + 1} />
          ))}
        </ol>
      </section>

      <section aria-labelledby="mundo" className="flex flex-col gap-4">
        <h2 id="mundo" className="text-h3">
          Los grandes del mundo
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mundo.map((i) => (
            <TarjetaInversor key={i.slug} inversor={i} />
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-3">
        <AvisoInversores />
        <CreditosFotos inversores={[...foco, ...mundo]} />
      </div>
    </div>
  );
}
