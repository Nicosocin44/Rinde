import type { TasasDeBanco, TasasUvaDeBanco } from "@/lib/data/servicios/depositos";
import { porcentaje } from "@/lib/format";
import { ProviderMark } from "@/components/ui/provider-mark";

type Props = { id: string; titulo: string; bajada: string; plazos: readonly number[]; bancos: (TasasDeBanco | TasasUvaDeBanco)[]; /** La columna de qué pasa al cortar antes (solo UVA). */ conCorte?: boolean };

/** Lo que publica cada banco, por plazo. Sin destacar al mejor: son algunos bancos, no todos, y otro puede pagar más. */
export function TasasPorBanco({ id, titulo, bajada, plazos, bancos, conCorte = false }: Props) {
  return (
    <section aria-labelledby={id} className="mt-12 lg:mt-16">
      <h2 id={id} className="text-h3">
        {titulo}
      </h2>
      <p className="mt-2 mb-5 max-w-2xl text-chico text-pretty text-text-2">{bajada}</p>
      <table className="w-full max-w-3xl text-[14px] sm:text-[15px]">
        <thead>
          <tr className="border-b border-border align-bottom text-label">
            <th scope="col" className="pb-3 text-left font-[inherit]">
              Banco
            </th>
            {plazos.map((p) => (
              <th key={p} scope="col" className="pb-3 pl-2 text-right font-[inherit] sm:pl-4">
                {p}
                <span className="block sm:inline"> días</span>
              </th>
            ))}
            {conCorte && (
              <th scope="col" className="w-20 pb-3 pl-2 text-right font-[inherit] sm:w-auto sm:pl-4">
                Si lo cortás antes
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {bancos.map((b) => (
            <tr key={b.id} className="border-b border-border">
              <th scope="row" className="py-3 text-left font-normal">
                <span className="flex items-center gap-3">
                  <ProviderMark proveedorId={b.proveedorId} className="max-sm:hidden" />
                  {b.banco}
                </span>
              </th>
              {plazos.map((p) => (
                <td key={p} className="tabular py-3 pl-2 text-right sm:pl-4">
                  {b.porPlazo[p] !== undefined ? porcentaje(b.porPlazo[p], 2) : <span className="text-text-3">—</span>}
                </td>
              ))}
              {conCorte && "corte" in b && (
                <td className="tabular py-3 pl-2 text-right sm:pl-4">{b.corte === false ? "No se puede" : b.corte.tna !== null ? porcentaje(b.corte.tna, 2) : <span className="text-text-3">—</span>}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
