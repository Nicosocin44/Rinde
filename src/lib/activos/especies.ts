import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { RATIOS_CEDEARS } from "@data/ar/ratios-cedears";

/**
 * En BYMA cada CEDEAR y cada acción cotiza en pesos y, aparte, en dólares: con una D (MEP) o una C (cable) al final.
 * AAPLD es Apple en dólares, no otro CEDEAR. Su precio no puede aparecer como si fueran pesos.
 */
type Fila = { symbol: string; c: number | null };

/** Los que terminan en D o C y cotizan en pesos (YPFD, AMD, BA.C): están en el listado de BYMA o en nuestras listas. */
const cotizaEnPesos = (t: string) => t in RATIOS_CEDEARS || t in CEDEARS || t in PANEL_LIDER || t in ACCIONES_GENERAL;

/** ¿`raiz` es `ticker` sin uno de sus caracteres? GOGL de GOOGL, TGN4 de TGNO4, AKOB de AKO.B. */
const conUnoMenos = (ticker: string, raiz: string) => ticker.length === raiz.length + 1 && [...ticker].some((_, i) => ticker.slice(0, i) + ticker.slice(i + 1) === raiz);

/** En pesos vale unas 1.600 veces más que en dólares. Alcanza con cien: deja pasar un precio viejo y no dos activos parecidos. */
const VECES = 100;

/**
 * Las especies en dólares de un panel de data912, cada una con su ticker en pesos: AAPLD → AAPL, GOGLD → GOOGL.
 * - Lo común es el ticker más la D o la C, a veces con un punto (B.D).
 * - Si con la letra no entra en el largo que usa BYMA, le saca un carácter al ticker (GOGLD, TGN4D, ALAD). Como se podría
 *   confundir con otro activo, se pide además que valga al menos cien veces menos.
 */
export function especiesEnDolares(panel: readonly Fila[]): Map<string, string> {
  const enDolares = panel.filter((p) => /[DC]$/.test(p.symbol) && !cotizaEnPesos(p.symbol));
  const candidatas = new Set(enDolares.map((p) => p.symbol));
  const todos = new Set(panel.map((p) => p.symbol));
  const especies = new Map<string, string>();
  for (const { symbol, c } of enDolares) {
    const raiz = symbol.replace(/\.?[DC]$/, "");
    if (todos.has(raiz) && !candidatas.has(raiz)) {
      especies.set(symbol, raiz);
      continue;
    }
    const recortado = c && c > 0 ? panel.find((p) => conUnoMenos(p.symbol, raiz) && (p.c ?? 0) > c * VECES) : undefined;
    if (recortado) especies.set(symbol, recortado.symbol);
    // La especie de un activo que no está en nuestras listas y termina en D o C (ELPCD, de ELPC).
    else if (todos.has(raiz)) especies.set(symbol, raiz);
  }
  return especies;
}
