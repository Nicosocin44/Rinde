import Link from "next/link";
import { delta, pesos } from "@/lib/format";
import type { Movido } from "@/lib/rankings/movidos";

/**
 * Cinta de cotizaciones: una franja sol, fina y derecha, al pie de la pizarra. Pasa lo más operado del día en la Bolsa
 * (acciones y CEDEARs), que es lo que no está en el tablero de arriba. Gira sola y continua, como una rueda, y se frena
 * al pasar el mouse (DISENO.md §7, excepción pedida por los fundadores).
 */
export function CintaCotizaciones({ activos }: { activos: Movido[] }) {
  if (activos.length < 6) return null;
  const fila = (copia: number) => (
    <ul aria-hidden={copia > 0 || undefined} className="flex shrink-0 items-center">
      {activos.map((a) => (
        <li key={`${copia}-${a.ticker}`}>
          <Link href={`/activo/${encodeURIComponent(a.ticker)}`} tabIndex={copia > 0 ? -1 : undefined} className="flex h-10 items-center gap-2 px-4 text-[14px] whitespace-nowrap tabular-nums hover:bg-tinta/8">
            <span className="font-bold">{a.ticker}</span>
            <span>{pesos(a.precio, a.precio >= 1000 ? 0 : 2)}</span>
            <span className={a.variacion > 0 ? "font-semibold text-gain" : a.variacion < 0 ? "font-semibold text-loss" : "font-semibold"}>{delta(a.variacion, 2).replace("+", "▲ ").replace("−", "▼ ")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="sobre-color a-sangre overflow-hidden bg-sol !px-0" aria-label="Lo más operado de hoy" role="region">
      <div className="cinta">
        {fila(0)}
        {fila(1)}
        {fila(2)}
      </div>
    </div>
  );
}
