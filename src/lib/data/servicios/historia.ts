import { TICKER_EEUU_DE_CEDEAR } from "@data/ar/sec";
import { compactar, redondearPrecio, redondearVelas, velasEnOtraMoneda, type Vela, type VelaCompacta } from "@/lib/calculos";
import * as ad from "../adapters/argentinadatos";
import * as binance from "../adapters/binance";
import * as yahoo from "../adapters/yahoo";
import { tipoDeActivo, velasDe } from "./activo";
import { cargarHistorico } from "./dolar";
import { claseDeFicha, velas912 } from "./fichas";

/** Las series del gráfico de una ficha: en pesos, en dólares o la de la acción en EE.UU. (CEDEAR sin historia propia). */
export const SERIES_HISTORIA = ["ars", "usd", "eeuu"] as const;
export type SerieHistoria = (typeof SERIES_HISTORIA)[number];

/** Con velas, la línea sale de sus cierres. USDT y USDC no tienen velas: solo el precio de cada día. */
export type HistoriaAnterior = { velas: VelaCompacta[] } | { serie: [string, number][] };

/**
 * Los precios de antes de una fecha, para cuando alguien elige 5A o Máx en el gráfico de una ficha. Son los mismos que
 * arma la ficha (mismas fuentes y mismas cuentas), que manda solo el último año. null = no hay nada para mostrar.
 */
export async function cargarHistoriaAnterior(ticker: string, serie: SerieHistoria, antesDe: string): Promise<HistoriaAnterior | null> {
  const clase = claseDeFicha(ticker);
  if (clase === "lecap") return null;
  if (clase === "cripto" && ticker !== "BTC" && ticker !== "ETH") {
    const puntos = (await ad.historicoDolar("cripto"))
      .map((p): [string, number] => [p.fecha.slice(0, 10), redondearPrecio(p.venta)])
      .filter(([fecha]) => fecha < antesDe)
      .sort((a, b) => a[0].localeCompare(b[0]));
    return serie === "ars" && puntos.length > 0 ? { serie: puntos } : null;
  }
  const velas = (await todasLasVelas(ticker, clase, serie)).filter((v) => v.fecha < antesDe);
  return velas.length > 0 ? { velas: redondearVelas(compactar(velas)) } : null;
}

async function todasLasVelas(ticker: string, clase: ReturnType<typeof claseDeFicha>, serie: SerieHistoria): Promise<Vela[]> {
  if (clase === "bono") return serie === "eeuu" ? [] : velas912("bonds", serie === "usd" ? `${ticker}D` : ticker);
  if (clase === "cripto") {
    if (serie === "eeuu") return [];
    const enDolares = await binance.historiaDiaria(ticker as "BTC" | "ETH");
    if (serie === "usd") return enDolares;
    const dolar = (await ad.historicoDolar("cripto")).map((p) => ({ fecha: p.fecha.slice(0, 10), valor: p.venta }));
    return velasEnOtraMoneda(enDolares, dolar, "multiplicar");
  }
  const tipo = await tipoDeActivo(ticker);
  if (!tipo) return [];
  if (serie === "eeuu") return tipo === "cedear" ? yahoo.historicoDiario(TICKER_EEUU_DE_CEDEAR[ticker] ?? ticker) : [];
  const { velas } = await velasDe(tipo, ticker);
  if (serie === "ars") return velas;
  const dolar = await cargarHistorico();
  return dolar.ok ? velasEnOtraMoneda(velas, dolar.data.mep.map((p) => ({ fecha: p.fecha.slice(0, 10), valor: p.valor })), "dividir") : [];
}
