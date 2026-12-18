import type { ResumenPlazo } from "@/lib/calculos/curvas";
import { numero, porcentaje } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Cuánto cambió un tramo en la semana, en puntos y con flecha (nunca solo con color). */
function Cambio({ valor }: { valor: number | null }) {
  if (valor === null) return null;
  const puntos = valor * 100;
  const igual = Math.abs(puntos) < 0.05;
  return (
    <span className="tabular text-micro whitespace-nowrap">
      {igual ? (
        "= 0,0"
      ) : (
        <>
          <span aria-hidden>{puntos > 0 ? "▲" : "▼"}</span> {numero(Math.abs(puntos), 1)}
        </>
      )}
      <span className="sr-only">{igual ? " puntos: igual que hace una semana" : puntos > 0 ? " puntos más que hace una semana" : " puntos menos que hace una semana"}</span>
    </span>
  );
}

/**
 * La tasa promedio de cada tramo de la curva (corto, mediano y largo), arriba del gráfico. Con una sola fila (LECAPs)
 * la cifra va grande; con varias (Globales y Bonares), una línea por fila con su color.
 */
export function ResumenPlazos({ filas, conCambio }: { filas: { nombre?: string; color?: string; resumen: ResumenPlazo[] }[]; conCambio: boolean }) {
  const plazos = filas[0]?.resumen.map((r) => r.plazo) ?? [];
  const una = filas.length === 1;
  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:gap-6">
        {plazos.map((plazo, i) => (
          <div key={plazo.nombre} className={cn("min-w-0", i > 0 && "border-l border-border pl-3 sm:pl-6")}>
            <p className="text-chico font-semibold text-text">{plazo.nombre}</p>
            <p className="text-micro">{plazo.rotulo}</p>
            <div className={cn("mt-2 flex flex-col", una ? "gap-0.5" : "gap-1.5")}>
              {filas.map((f) => {
                const r = f.resumen[i]!;
                if (r.promedio === null) return <p key={f.nombre ?? "unica"} className="text-chico text-text-3">Sin {una ? "letras" : "bonos"}</p>;
                return una ? (
                  <p key="unica" className="flex flex-wrap items-baseline gap-x-2">
                    <span className="tabular text-[24px] leading-tight font-semibold tracking-[-0.02em] lg:text-[28px]">{porcentaje(r.promedio, 1)}</span>
                    {conCambio && <Cambio valor={r.cambio} />}
                  </p>
                ) : (
                  <p key={f.nombre} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="inline-flex items-center gap-1.5">
                      {/* En el celular, el color dice cuál es (está en la leyenda); desde tablet, también el nombre. */}
                      <span className="size-1.5 shrink-0 -translate-y-0.5 rounded-full" style={{ background: f.color }} aria-hidden />
                      <span className="tabular text-[17px] font-semibold lg:text-[19px]">{porcentaje(r.promedio, 1)}</span>
                    </span>
                    <span className="sr-only text-micro sm:not-sr-only">{f.nombre}</span>
                    {conCambio && <Cambio valor={r.cambio} />}
                  </p>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {conCambio && <p className="mt-3 text-micro">▲▼ Cuántos puntos subió o bajó la tasa promedio del tramo en la semana.</p>}
    </div>
  );
}

/** Botón para mostrar u ocultar la curva de hace una semana (línea punteada). */
export function BotonSemana({ activo, onCambiar, fecha }: { activo: boolean; onCambiar: (v: boolean) => void; fecha: string }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={() => onCambiar(!activo)}
      className={cn(
        "inline-flex items-center gap-2 rounded-(--radius-chip) px-2 py-1 text-chico transition-colors focus-visible:outline-2 focus-visible:outline-accent",
        activo ? "bg-surface-2 text-text" : "text-text-3 hover:text-text-2",
      )}
    >
      <svg width="18" height="6" aria-hidden className="shrink-0">
        <line x1="1" x2="17" y1="3" y2="3" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
      Hace una semana <span className="text-text-3">({fecha})</span>
    </button>
  );
}
