import { d } from "@/lib/calculos";
import type { Estados } from "@/lib/calculos";
import { dolares, mesAnio, pesos } from "@/lib/format";
import type { RatioCedear } from "./ratio";

export type Pregunta = { pregunta: string; respuesta: string };

/**
 * Lo que la gente pregunta en Google sobre un CEDEAR, contestado con los datos de hoy de esa ficha. Si falta un dato, esa
 * pregunta no va. Es información: nada de "¿conviene comprar?".
 */
export function preguntasCedear({
  ticker,
  precio,
  ratio,
  accionUsd,
  ccl,
  conEspecieD,
}: {
  ticker: string;
  precio: number | null;
  ratio: RatioCedear | null;
  /** Lo que vale la acción en EE.UU. */
  accionUsd: number | null;
  ccl: number | null;
  /** Se puede operar en dólares (hoy tiene precio la especie D). */
  conEspecieD: boolean;
}): Pregunta[] {
  const p: Pregunta[] = [];
  if (ratio) p.push({ pregunta: `¿Cuántos CEDEARs de ${ticker} son una acción?`, respuesta: respuestaRatio(ratio, precio) });
  if (accionUsd) {
    p.push({
      pregunta: "¿Qué mueve su precio en pesos?",
      respuesta: `Dos cosas: la acción en Estados Unidos, que está a ${dolares(accionUsd, 2)}, y el dólar CCL (contado con liquidación)${ccl ? `, que en este CEDEAR da ${pesos(ccl, 2)}` : ""}. Puede subir en pesos aunque la acción baje, si el dólar sube más.`,
    });
  }
  p.push({
    pregunta: `¿Cómo se compra ${ticker} desde Argentina?`,
    respuesta: `Con una cuenta en un broker, en pesos con el código ${ticker}${conEspecieD ? ` o en dólares con el código ${ticker}D` : ""}.${precio ? ` Un CEDEAR cuesta hoy ${pesos(precio, 2)}, más la comisión del broker.` : ""}`,
  });
  return p;
}

function respuestaRatio({ cedears, acciones }: RatioCedear, precio: number | null): string {
  if (cedears === 1 && acciones === 1) return "Uno: cada CEDEAR equivale a una acción.";
  if (cedears === 1) return `Menos de uno: cada CEDEAR equivale a ${acciones} acciones.`;
  if (acciones > 1) return `${cedears} CEDEARs equivalen a ${acciones} acciones.`;
  return `${cedears}. Cada CEDEAR es una parte de la acción${precio ? `: juntar una entera cuesta hoy ${pesos(d(precio).mul(cedears).toNumber(), 2)}` : ""}.`;
}

/** El último dividendo trimestral que la empresa informó en sus balances, si es de alguno de los dos últimos trimestres. */
export function ultimoDividendo(trimestral: Pick<Estados, "periodos" | "valores"> | null): { porAccion: number; trimestre: string } | null {
  if (!trimestral) return null;
  const n = trimestral.periodos.length;
  for (let i = n - 1; i >= Math.max(0, n - 2); i--) {
    const x = trimestral.valores.dividendoPorAccion[i];
    if (x && x > 0) return { porAccion: x, trimestre: trimestral.periodos[i]!.fin };
  }
  return null;
}

export function preguntaDividendo(ticker: string, ultimo: { porAccion: number; trimestre: string }, ratio: RatioCedear): Pregunta {
  const porCedear = d(ultimo.porAccion).mul(ratio.acciones).div(ratio.cedears).toNumber();
  const uno = ratio.cedears === ratio.acciones;
  return {
    pregunta: `¿${ticker} paga dividendos?`,
    respuesta: `Sí. En el trimestre que cerró en ${mesAnio(ultimo.trimestre)} informó ${dolares(ultimo.porAccion, 2)} por acción${uno ? "" : `: son ${dolares(porCedear, porCedear < 0.1 ? 4 : 2)} por CEDEAR`}, antes de impuestos y de la comisión del banco que lo emite.`,
  };
}
