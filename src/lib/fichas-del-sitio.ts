import { BONOS_USD } from "@data/ar/bonos-usd";
import { NOMBRES_CEDEARS } from "@data/ar/cedears-nombres";
import { LECAPS } from "@data/ar/lecaps";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";

/**
 * Qué fichas de /activo conocemos de antemano y cuál es la dirección oficial de cada una. De acá sale el mapa del
 * sitio (src/app/sitemap.ts), con las mismas listas que usa la web: un activo que se suma a una lista entra solo.
 */

export const CRIPTOS = ["BTC", "ETH", "USDT", "USDC"] as const;

/**
 * El ticker de la dirección oficial de una ficha: en mayúsculas, y el de BYMA cuando se escribe el de Estados Unidos
 * (BRK.B → BRKB). Así /activo/ggal y /activo/GGAL no compiten en Google como dos páginas.
 * BAC es Bank of America en Estados Unidos, pero en BYMA es Boeing en dólares cable: se abre la de BA.C, el CEDEAR del banco.
 */
export function tickerOficial(ticker: string): string {
  const t = ticker.toUpperCase();
  if (t === "BAC") return "BA.C";
  const sinPunto = t.replaceAll(".", "");
  return sinPunto !== t && sinPunto in CEDEARS ? sinPunto : t;
}

/**
 * Los tickers de todas las fichas, sin repetir: CEDEARs (los de la lista curada y los demás que se operan seguido),
 * acciones del panel líder y del general, bonos en dólares, cripto y las LECAPs/BONCAPs que no vencieron. `letrasDelDia`
 * son las de la curva de hoy: una licitación nueva entra aunque todavía no esté en la tabla de data/ar/lecaps.ts.
 */
export function fichasDelSitio(hoy: string, letrasDelDia: readonly { ticker: string; vencimiento: string }[] = []): string[] {
  const letras = [...LECAPS, ...letrasDelDia].filter((l) => l.vencimiento > hoy).map((l) => l.ticker);
  const todas = [...Object.keys(CEDEARS), ...Object.keys(NOMBRES_CEDEARS), ...Object.keys(PANEL_LIDER), ...Object.keys(ACCIONES_GENERAL), ...BONOS_USD.map((b) => b.ticker), ...CRIPTOS, ...letras];
  return [...new Set(todas.map(tickerOficial))];
}
