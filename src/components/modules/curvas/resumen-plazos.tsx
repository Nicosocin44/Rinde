import type { ResumenPlazo } from "@/lib/calculos/curvas";
import { numero, porcentaje } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Cuánto cambió un tramo en la semana, en puntos: verde si subió, rojo si bajó, siempre con flecha (nunca solo con color). */
function Cambio({ valor }: { valor: number | null }) {
  if (valor === null) return null;
  const puntos = valor * 100;
  const igual = Math.abs(puntos) < 0.05;
  return (
    <span className={cn("tabular text-micro font-medium whitespace-nowrap", igual ? "text-text-3" : puntos > 0 ? "text-gain" : "text-loss")}>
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
export function ResumenPlazos({ filas, desde }: { filas: { nombre?: string; color?: string; resumen: ResumenPlazo[] }[]; desde: string | null }) {
  const conCambio = desde !== null;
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
      {conCambio && <p className="mt-3 text-micro">▲▼ Cuántos puntos subió o bajó la tasa promedio del tramo desde el {desde}.</p>}
    </div>
  );
}
