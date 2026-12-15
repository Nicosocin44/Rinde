import { RATIOS_CEDEARS } from "@data/ar/ratios-cedears";
import { d } from "@/lib/calculos";

/** 24 CEDEARs = 1 acción → { cedears: 24, acciones: 1 }. */
export type RatioCedear = { cedears: number; acciones: number };

/** El ratio oficial de un CEDEAR (listado de BYMA). null si no está. */
export function ratioOficial(ticker: string): RatioCedear | null {
  const [cedears, acciones] = (RATIOS_CEDEARS[ticker] ?? "").split(":").map(Number);
  return cedears && acciones ? { cedears, acciones } : null;
}

/** Hasta cuánto puede alejarse del dólar de hoy: deja pasar un precio de hace unos días, no un cambio de ratio. */
const TOLERANCIA = 0.25;

/**
 * ¿El ratio coincide con los precios de hoy? Precio en pesos × ratio ÷ precio en EE.UU. tiene que dar un dólar parecido
 * al de hoy. Si no, el ratio cambió o el listado está mal, y no se muestra. Sin precios para comparar, vale el oficial.
 */
export function ratioCoincide(r: RatioCedear, precios: { cedearArs: number | null; accionUsd: number | null; dolar: number | null }): boolean {
  const { cedearArs, accionUsd, dolar } = precios;
  if (!cedearArs || !accionUsd || !dolar) return true;
  return d(cedearArs).mul(r.cedears).div(r.acciones).div(accionUsd).div(dolar).minus(1).abs().lte(TOLERANCIA);
}

/** "24 CEDEARs = 1 acción", "1 CEDEAR = 3 acciones". */
export function textoRatio({ cedears, acciones }: RatioCedear): string {
  return `${cedears} ${cedears === 1 ? "CEDEAR" : "CEDEARs"} = ${acciones} ${acciones === 1 ? "acción" : "acciones"}`;
}
