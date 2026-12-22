import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { Sparkline } from "@/components/charts/sparkline";
import { Cifra } from "@/components/ui/cifra";
import { Delta } from "@/components/ui/delta";
import { Destello } from "@/components/ui/destello";
import { PuntoVivo } from "@/components/ui/frescura";
import type { Merval } from "@/lib/data/servicios/mercados";
import type { CotizacionDolar, IndiceEEUU, Macro, OpcionPesos } from "@/lib/data/types";
import { fechaLarga, hora, nombreMes, numero, pesos, porcentaje } from "@/lib/format";
import { cn } from "@/lib/cn";

const TIPO: Record<OpcionPesos["tipo"], string> = {
  billetera: "Billetera",
  cuenta: "Cuenta remunerada",
  fci: "Fondo, sin plazo",
  plazo_fijo: "Plazo fijo",
  caucion: "Caución",
  lecap: "Letra del Tesoro",
};

/**
 * La pizarra del Inicio: el tablero de cotizaciones de una casa de cambio o de la Bolsa. En una sola pantalla, todos los
 * dólares, las tasas en pesos y el mercado, y arriba la respuesta del día en una frase. Cada renglón lleva a su detalle.
 */
export function Pizarra({
  cotizaciones,
  tasas,
  liquida,
  macro,
  merval,
  sp500,
  abierto,
}: {
  cotizaciones: CotizacionDolar[];
  /** La mejor de cada tipo, ya ordenadas por rendimiento. */
  tasas: OpcionPesos[];
  liquida: OpcionPesos | null;
  macro: Macro | null;
  merval: Merval | null;
  sp500: IndiceEEUU | null;
  abierto: boolean;
}) {
  const ahora = new Date();
  const mep = cotizaciones.find((c) => c.id === "mep") ?? null;
  const inflacion = macro?.inflacionMensual.at(-1) ?? null;
  const frase = `${mep ? `Hoy el dólar MEP está a ${pesos(mep.venta, 0)} y tu` : "Hoy tu"} plata rinde ${liquida ? `hasta ${porcentaje(liquida.tna, 1)} sin plazo` : "según dónde la dejes"}.`;

  return (
    <section aria-labelledby="titulo-portada" className="pizarra a-sangre bg-bg pt-6 pb-8 lg:pt-9 lg:pb-11">
      <p className="flex items-center gap-2 text-chico text-text-2">
        <PuntoVivo estado={abierto ? "live" : "close"} />
        {fechaLarga(ahora)}. {abierto ? "Mercado abierto" : "Mercado cerrado"}, {hora(ahora)}.
      </p>
      <h1 id="titulo-portada" className="mt-3 max-w-[34ch] text-display text-balance">
        {frase}
      </h1>

      <div className="mt-7 grid gap-8 lg:mt-9 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-14">
        <Tablero titulo="Dólar" href="/dolar" verTodo="Dónde comprarlo">
          <div aria-hidden className="grid h-9 grid-cols-[minmax(0,1fr)_104px_72px] items-center gap-x-4 border-b border-border text-label md:grid-cols-[minmax(0,1fr)_116px_116px_84px_92px]">
            <span />
            <span className="hidden text-right md:block">Vendés a</span>
            <span className="text-right">Comprás a</span>
            <span className="text-right">Hoy</span>
            <span className="hidden text-right md:block">30 días</span>
          </div>
          <ul>
            {cotizaciones.map((c) => (
              <li key={c.id} className={cn("border-b border-border", c.id === "mayorista" && "max-md:hidden")}>
                <Link href="/dolar" className="group grid h-12 grid-cols-[minmax(0,1fr)_104px_72px] items-center gap-x-4 md:h-[52px] md:grid-cols-[minmax(0,1fr)_116px_116px_84px_92px]">
                  <span className="truncate text-[16px] font-medium underline-offset-4 group-hover:underline lg:text-[17px]">{c.nombre}</span>
                  <span className="hidden text-right text-[17px] text-text-2 md:block">{c.compra ? <Cifra valor={c.compra} compuesta={false} uniforme /> : "—"}</span>
                  <span className="text-right text-[18px] font-semibold lg:text-[20px]">
                    <Destello valor={c.venta}>
                      {c.id === "mep" ? (
                        <ViewTransition name="cifra-mep" share="morph" default="none">
                          <Cifra valor={c.venta} compuesta={false} uniforme />
                        </ViewTransition>
                      ) : (
                        <Cifra valor={c.venta} compuesta={false} uniforme />
                      )}
                    </Destello>
                  </span>
                  <Delta valor={c.variacion} className="justify-end text-[14px] font-medium" />
                  <span className="hidden justify-end md:flex">
                    <Sparkline valores={c.serie} ancho={84} alto={24} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!cotizaciones.length && <p className="py-6 text-[15px] text-text-2">No pudimos traer el dólar. Probá en un minuto.</p>}
        </Tablero>

        <div className="flex flex-col gap-8">
          <Tablero titulo="Tasas en pesos" href="/pesos/billeteras" verTodo="Todas las tasas">
            <div aria-hidden className="grid h-9 grid-cols-[minmax(0,1fr)_72px_72px] items-center gap-x-4 border-b border-border text-label">
              <span />
              <span className="text-right">TNA</span>
              <span className="text-right">TEA</span>
            </div>
            <ul>
              {tasas.map((o) => (
                <li key={o.id} className="grid h-12 grid-cols-[minmax(0,1fr)_72px_72px] items-center gap-x-4 border-b border-border">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] leading-5 font-medium">{o.nombre}</span>
                    <span className="block truncate text-[13px] leading-[17px] text-text-3">
                      {TIPO[o.tipo]}
                      {o.plazoDias && o.tipo !== "fci" ? `, ${o.plazoDias} días` : ""}
                    </span>
                  </span>
                  <span className="tabular text-right text-[18px] font-semibold">{porcentaje(o.tna, 1)}</span>
                  <span className="tabular text-right text-[15px] text-text-2">{porcentaje(o.tea, 1)}</span>
                </li>
              ))}
            </ul>
            {!tasas.length && <p className="py-6 text-[15px] text-text-2">No pudimos traer las tasas. Probá en un minuto.</p>}
          </Tablero>

          <Tablero titulo="Mercado" href="/mercados" verTodo="Ver mercados">
            <dl className="grid grid-cols-2 border-t border-border">
              <Celda etiqueta="Riesgo país" valor={macro?.riesgoPais ? numero(macro.riesgoPais.valor, 0) : null} variacion={macro?.riesgoPais?.variacion} />
              <Celda etiqueta="Merval" valor={merval ? numero(merval.puntos, 0) : null} variacion={merval?.variacion} />
              <Celda etiqueta="S&P 500, en dólares" valor={sp500?.variacionUsd != null ? <Delta valor={sp500.variacionUsd} /> : null} />
              <Celda etiqueta={inflacion ? `Inflación de ${nombreMes(inflacion.fecha).toLowerCase()}` : "Inflación"} valor={inflacion ? porcentaje(inflacion.valor, 1) : null} />
            </dl>
          </Tablero>
        </div>
      </div>
    </section>
  );
}

function Tablero({ titulo, href, verTodo, children }: { titulo: string; href: string; verTodo: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <h2 className="text-h3">{titulo}</h2>
        <Link href={href} className="-my-2 py-2 text-[14px] font-medium text-text-2 underline decoration-border-strong underline-offset-4 transition-colors hover:text-text hover:decoration-current">
          {verTodo}
        </Link>
      </div>
      {children}
    </div>
  );
}

function Celda({ etiqueta, valor, variacion }: { etiqueta: string; valor: ReactNode; variacion?: number | null }) {
  return (
    <div className="border-b border-border py-2.5 odd:pr-4 even:border-l even:pl-4">
      <dt className="text-[13px] leading-[17px] text-text-3">{etiqueta}</dt>
      <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[18px] font-semibold">
        <span className="tabular">{valor ?? "—"}</span>
        {variacion !== undefined && variacion !== null && <Delta valor={variacion} className="text-[14px] font-medium" />}
      </dd>
    </div>
  );
}
