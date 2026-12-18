import type { Pregunta } from "@/lib/activos/preguntas";
import { d, primaContraMep } from "@/lib/calculos";
import type { Cripto } from "@/lib/data/types";
import { dolares, numero, pesos, porcentaje } from "@/lib/format";

/** Como se lo nombra en una pregunta. */
const NOMBRE: Record<string, string> = { BTC: "bitcoin", ETH: "ethereum", USDT: "USDT", USDC: "USDC" };

/** Lo que se pregunta en Google sobre el precio de una cripto en Argentina, con los números de hoy. */
export function preguntasCripto({ cripto, precioUsd, mep }: { cripto: Cripto; precioUsd: number | null; mep: number | null }): Pregunta[] {
  const { simbolo, precioArs } = cripto;
  const n = NOMBRE[simbolo] ?? simbolo;
  const estable = simbolo === "USDT" || simbolo === "USDC";
  const orden = [...cripto.exchanges].sort((a, b) => a.compras - b.compras);
  const barato = orden[0];
  const caro = orden.at(-1);
  const p: Pregunta[] = [];
  if (estable) {
    p.push({
      pregunta: simbolo === "USDT" ? "¿A cuánto está hoy el dólar cripto?" : "¿A cuánto está hoy el USDC en pesos?",
      respuesta: `A ${pesos(precioArs, 2)}. ${simbolo === "USDT" ? "El dólar cripto es lo que sale en pesos un USDT, la moneda digital que vale un dólar: " : "Un USDC vale un dólar y "}se compra y se vende a toda hora, también el fin de semana.`,
    });
    const prima = mep ? primaContraMep(precioArs, mep) : null;
    if (mep && prima !== null) {
      p.push({
        pregunta: "¿Sale más barato que el dólar MEP?",
        respuesta: `${Math.abs(prima) < 0.0005 ? "Hoy salen lo mismo" : `Hoy sale ${porcentaje(Math.abs(prima), 1)} más ${prima > 0 ? "caro" : "barato"}`}: el MEP está a ${pesos(mep, 2)}. El MEP se compra en un broker, con bonos; el ${simbolo}, en un exchange o una billetera.`,
      });
    }
  } else if (precioUsd) {
    p.push({
      pregunta: `¿Cuánto vale hoy un ${n} en dólares y en pesos argentinos?`,
      respuesta: `${dolares(precioUsd, 0)} en el mercado internacional y ${pesos(precioArs, 0)} acá. El precio en pesos sigue dos cosas: lo que vale en dólares y el dólar cripto. Por eso puede subir en pesos aunque baje en dólares.`,
    });
  }
  if (barato) {
    const cantidad = d(100_000).div(barato.compras);
    p.push({
      pregunta: estable ? `¿Cuántos ${simbolo} compro con $ 100.000?` : `¿Puedo comprar menos de un ${n}?`,
      respuesta: `${estable ? "" : "Sí, la parte que quieras. "}Con $ 100.000 comprás hoy ${numero(cantidad.toNumber(), estable ? 2 : simbolo === "BTC" ? 6 : 4)} ${simbolo} en ${barato.nombre}, el más barato, con las comisiones incluidas.`,
    });
  }
  if (barato && caro && caro.compras > barato.compras) {
    p.push({
      pregunta: "¿Por qué no sale lo mismo en todos lados?",
      respuesta: `Porque cada exchange pone su precio y su comisión. Hoy, entre el más barato (${barato.nombre}) y el más caro (${caro.nombre}) hay ${porcentaje(caro.compras / barato.compras - 1, 1)} de diferencia para comprar lo mismo.`,
    });
  }
  return p;
}
