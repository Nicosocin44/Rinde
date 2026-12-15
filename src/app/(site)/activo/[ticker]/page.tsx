import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tituloAccion, tituloBono, tituloLetra } from "@/lib/activos/titulos";
import { FichaAccion } from "@/components/modules/activo/ficha-accion";
import { FichaBonoVista } from "@/components/modules/activo/ficha-bono";
import { FichaCriptoVista } from "@/components/modules/activo/ficha-cripto";
import { FichaLetraVista } from "@/components/modules/activo/ficha-letra";
import { ErrorState } from "@/components/ui/estados";
import { obtenerActivo, obtenerCotizaciones, obtenerFichaBono, obtenerFichaCripto, obtenerFichaLetra } from "@/lib/data";
import { normalizarTicker } from "@/lib/data/servicios/activo";
import { claseDeFicha, esCripto } from "@/lib/data/servicios/fichas";
import { tickerOficial } from "@/lib/fichas-del-sitio";

export const revalidate = 30;

type Props = { params: Promise<{ ticker: string }> };

/**
 * Una sola ruta para todos los activos: /activo/AAPL, /activo/GGAL, /activo/AL30, /activo/S30N6, /activo/BTC.
 * Primero se resuelve qué tipo de activo es (cripto, bono, letra o, si no, CEDEAR/acción) y se carga su ficha.
 */
async function cargar(params: Props["params"]) {
  const escrito = normalizarTicker((await params).ticker);
  if (!escrito) return null;
  // Con el ticker de Estados Unidos (BRK.B) se abre la ficha del de BYMA (BRKB).
  const ticker = tickerOficial(escrito);
  const clase = claseDeFicha(ticker);
  if (clase === "cripto" && esCripto(ticker)) return { ticker, clase, r: await obtenerFichaCripto(ticker) } as const;
  if (clase === "bono") return { ticker, clase, r: await obtenerFichaBono(ticker) } as const;
  if (clase === "lecap") return { ticker, clase, r: await obtenerFichaLetra(ticker) } as const;
  const r = await obtenerActivo(ticker);
  return r ? ({ ticker, clase: "accion", r } as const) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await cargar(params);
  // Un ticker que no existe corta acá (si la página todavía no empezó a mandarse, responde 404).
  if (!c) notFound();
  // Una sola dirección por ficha: /activo/ggal y /activo/BRK.B le avisan a Google que la oficial es /activo/GGAL y /activo/BRKB.
  return { ...titulos(c), alternates: { canonical: `/activo/${c.ticker}` } };
}

function titulos(c: NonNullable<Awaited<ReturnType<typeof cargar>>>): Metadata {
  if (!c.r.ok) return { title: "Activo" };
  switch (c.clase) {
    case "cripto": {
      const x = c.r.data.cripto;
      const titulo = x.nombre.includes(x.simbolo) ? x.nombre : `${x.nombre} (${x.simbolo})`;
      return { title: `${titulo} hoy: precio en pesos y dólares`, description: `${x.nombre}: precio en pesos y en dólares, dónde comprarlo más barato, gráfico, rendimiento y noticias.` };
    }
    case "bono": {
      const b = c.r.data.bono;
      return tituloBono(b);
    }
    case "lecap": {
      const l = c.r.data.letra;
      return tituloLetra(l);
    }
    default:
      return tituloAccion(c.r.data);
  }
}

export default async function FichaPage({ params }: Props) {
  const c = await cargar(params);
  if (!c) notFound();
  if (!c.r.ok) return <ErrorState titulo="No pudimos traer los datos de este activo." detalle={c.r.error} />;
  switch (c.clase) {
    case "cripto":
      return <FichaCriptoVista f={c.r.data} asOf={c.r.asOf} estado={c.r.status} />;
    case "bono":
      return <FichaBonoVista f={c.r.data} asOf={c.r.asOf} estado={c.r.status} />;
    case "lecap":
      return <FichaLetraVista f={c.r.data} asOf={c.r.asOf} estado={c.r.status} />;
    default: {
      const cot = await obtenerCotizaciones();
      const mep = cot.ok ? (cot.data.find((x) => x.id === "mep")?.venta ?? null) : null;
      return <FichaAccion a={c.r.data} mepHoy={mep} asOf={c.r.asOf} estado={c.r.status} />;
    }
  }
}
