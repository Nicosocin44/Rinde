"use client";

import Link from "next/link";
import { useState } from "react";
import { MoneyInput } from "@/components/ui/money-input";
import type { FechaDePago, GrupoDePago } from "@/lib/bonos/pagos";
import { cobroDeNominales } from "@/lib/calculos/bonos";
import { fechaCorta, numero } from "@/lib/format";

/** Cuánto cobra cada bono en los dos próximos pagos, con los nominales de quien mira. */
export function PagosBonos({ fechas, grupos }: { fechas: FechaDePago[]; grupos: GrupoDePago[] }) {
  const [nominales, setNominales] = useState(1000);
  return (
    <section aria-labelledby="cuanto-cobras" className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        <div className="flex flex-col gap-1">
          <h2 id="cuanto-cobras" className="text-h3">
            Cuánto cobrás con cada bono
          </h2>
          <p className="max-w-xl text-chico text-text-2">Poné cuántos nominales tenés: es la cantidad que figura en tu broker.</p>
        </div>
        <MoneyInput etiqueta="Nominales" moneda="VN" valor={nominales} onChange={setNominales} className="sm:w-56" />
      </div>
      <table className="w-full text-[15px]">
        <caption className="sr-only">Pagos por bono con {numero(nominales, 0)} nominales, en dólares</caption>
        <thead>
          <tr className="border-b border-border text-label">
            <th scope="col" className="pb-3 text-left font-[inherit]">
              Bono
            </th>
            {fechas.map((f) => (
              <th scope="col" key={f.fecha} className="pb-3 pl-4 text-right font-[inherit] whitespace-nowrap">
                {fechaCorta(f.fecha, true)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grupos.map((g) => (
            <tr key={g.vencimiento} className="border-b border-border align-top">
              <th scope="row" className="py-4 text-left font-normal">
                <span className="font-medium">
                  {g.bonos.map((b, i) => (
                    <span key={b.ticker}>
                      {i > 0 && <span className="font-normal text-text-3"> y </span>}
                      <Link href={`/activo/${b.ticker}`} className="font-mono underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-accent">
                        {b.ticker}
                      </Link>
                    </span>
                  ))}
                </span>
                <span className="mt-1 block text-micro text-pretty">
                  {g.proximaCuota && g.proximaCuota > fechas[0]!.fecha ? `Devuelve capital desde el ${fechaCorta(g.proximaCuota, true)}` : `Quedan ${g.cuotas} cuotas de capital, hasta el ${fechaCorta(g.vencimiento, true)}`}
                </span>
              </th>
              {g.pagos.map((p, i) => {
                if (!p) return <td key={fechas[i]!.fecha} className="py-4 pl-4 text-right text-text-3">—</td>;
                const c = cobroDeNominales({ fecha: fechas[i]!.fecha, cupon: p.interes, amortizacion: p.capital }, nominales);
                return (
                  <td key={fechas[i]!.fecha} className="tabular py-4 pl-4 text-right whitespace-nowrap">
                    <span className={i === 0 ? "font-medium" : "text-text-2"}>US$ {numero(c.total.toNumber(), 2)}</span>
                    <span className="mt-1 block text-micro">
                      <span className="block sm:inline">{numero(c.cupon.toNumber(), 2)} de interés</span>
                      {c.amortizacion.gt(0) && (
                        <>
                          <span className="hidden sm:inline"> + </span>
                          <span className="block sm:inline">{numero(c.amortizacion.toNumber(), 2)} de capital</span>
                        </>
                      )}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
