import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { ErrorState } from "@/components/ui/estados";
import type { Lecap } from "@/lib/data/types";
import { fechaCorta, numero, porcentaje } from "@/lib/format";
import type { LetraVencida } from "@/lib/letras-vencidas";
import { Aviso, Parecidos, Ruta } from "./partes";

/** Cuándo venció, en una frase corta. Si la letra no está en nuestra tabla, la fecha es la que dice el código. */
export function fraseVencimiento(l: LetraVencida, hoy: string): string {
  const fecha = fechaCorta(l.vencimiento, true);
  const frase = l.vencimiento === hoy ? `vence hoy, ${fecha}` : `venció el ${fecha}`;
  return l.vf === null ? `Por su código, ${frase}` : `${frase.charAt(0).toUpperCase()}${frase.slice(1)}`;
}

/** Ficha de una LECAP o BONCAP que ya venció: cuándo, cuánto pagó y cuáles siguen vigentes. `vigentes` null = las fuentes no responden. */
export function FichaLetraVencida({ l, hoy, vigentes }: { l: LetraVencida; hoy: string; vigentes: Lecap[] | null }) {
  return (
    <>
      <PageHeader
        eyebrow={<Ruta seccion="LECAPs y BONCAPs" href="/pesos/lecaps" ticker={l.ticker} />}
        titulo={`${l.tipo} ${l.ticker}`}
        bajada={`${fraseVencimiento(l, hoy)}. Ya no se puede comprar.`}
      />

      {vigentes?.length ? (
        <Parecidos
          titulo="Las que siguen vigentes"
          items={vigentes.map((v) => ({
            ticker: v.ticker,
            nombre: `${v.tipo} ${v.ticker}`,
            valor: `${porcentaje(v.tea, 1)} TEA`,
            detalle: <span className="text-text-3">vence el {fechaCorta(v.vencimiento, true)}</span>,
            logo: false,
          }))}
        />
      ) : (
        <ErrorState compacto className="mt-12" titulo="No pudimos traer las letras vigentes." detalle="Probá de nuevo en unos minutos." />
      )}
      <Link href="/pesos/lecaps" className="mt-5 inline-block text-[15px] font-medium underline decoration-border-strong underline-offset-4 hover:decoration-text">
        Ver la curva y calcular cuánto cobrás
      </Link>

      <section aria-labelledby="si-la-tenias" className="mt-12 flex max-w-xl flex-col gap-3 lg:mt-16">
        <h2 id="si-la-tenias" className="text-h3">
          Si la tenías
        </h2>
        <p className="text-[16px] leading-[25px] text-text-2">
          Una {l.tipo} paga todo junto al vencimiento: lo que pusiste más los intereses.
          {l.vf !== null && (
            <>
              {" "}
              La {l.ticker} {l.vencimiento === hoy ? "paga" : "pagó"} <span className="tabular font-medium text-text">$ {numero(l.vf, 2)}</span> por cada 100 de valor nominal{l.vfEstimado ? " (valor estimado)" : ""}.
            </>
          )}{" "}
          Los pesos se acreditan en la cuenta del broker donde la tenías.
        </p>
      </section>
      <Aviso />
    </>
  );
}
