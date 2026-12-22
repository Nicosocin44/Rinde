import Link from "next/link";
import { Delta } from "@/components/ui/delta";
import { ProviderMark } from "@/components/ui/provider-mark";
import type { Movido } from "@/lib/rankings/movidos";
import { pesos } from "@/lib/format";

/** Un mercado (acciones o CEDEARs) con lo que más subió y lo que más bajó hoy entre lo más operado, lado a lado. */
export function Movidos({ titulo, suben, bajan }: { titulo: string; suben: Movido[]; bajan: Movido[] }) {
  if (!suben.length && !bajan.length) return null;
  return (
    <div>
      <h3 className="text-h3">{titulo}</h3>
      <div className="mt-2 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Lista etiqueta="Más subieron" activos={suben} vacio="Hoy no subió ninguna." />
        <Lista etiqueta="Más bajaron" activos={bajan} vacio="Hoy no bajó ninguna." />
      </div>
    </div>
  );
}

function Lista({ etiqueta, activos, vacio }: { etiqueta: string; activos: Movido[]; vacio: string }) {
  return (
    <div>
      <p className="border-b border-border pb-2 text-label">{etiqueta}</p>
      {activos.length === 0 && <p className="py-4 text-chico text-text-2">{vacio}</p>}
      <ul>
        {activos.map((a) => (
          <li key={a.ticker} className="border-b border-border">
            <Link href={`/activo/${encodeURIComponent(a.ticker)}`} className="grid h-14 grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 transition-colors hover:bg-surface-2/60">
              <ProviderMark activo={a.ticker} sigla={a.ticker.slice(0, 2)} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] leading-5 font-semibold">{a.ticker}</span>
                <span className="block truncate text-[13px] leading-[17px] text-text-3">{a.nombre ?? "Acción argentina"}</span>
              </span>
              <span className="flex flex-col items-end gap-0.5">
                <Delta valor={a.variacion} en="tabla" className="text-[14px]" />
                <span className="tabular text-[13px] leading-[17px] text-text-2">{pesos(a.precio, a.precio >= 1000 ? 0 : 2)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
