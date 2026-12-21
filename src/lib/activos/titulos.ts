import { bonoPorTicker } from "@data/ar/bonos-usd";
import { NOMBRES_CEDEARS } from "@data/ar/cedears-nombres";
import { LECAPS } from "@data/ar/lecaps";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { proximoPago } from "@/lib/calculos/bonos";
import { hoyAR } from "@/lib/calculos/fechas";
import { dolares, fechaCorta, pesos } from "@/lib/format";

/**
 * El título y la descripción de una ficha para Google. Arrancan con lo que la gente escribe al buscar, según Search
 * Console: en las empresas de afuera, el nombre y "acciones" mucho más que "cedear"; en las de acá y en los bonos, el
 * ticker y "cotización". No llevan el precio: Google los guarda por días y mostraría un número viejo. Sí llevan lo que
 * no cambia de un día para otro, como la fecha y el monto del próximo pago de un bono.
 */
export type TituloFicha = { title: string; description: string };

/**
 * El título de una ficha cuando ese día fallan las fuentes: sale de las listas propias. Sin esto, si Google pasaba justo
 * en ese momento, guardaba la página de AAPL con el título "Activo".
 */
export function tituloSinDatos(ticker: string, clase: "cripto" | "bono" | "lecap" | "accion"): TituloFicha {
  switch (clase) {
    case "cripto":
      return tituloCripto({ simbolo: ticker, nombre: ticker });
    case "bono":
      return tituloBono({ ticker, nombre: bonoPorTicker.get(ticker)?.nombre ?? ticker });
    case "lecap": {
      const letra = LECAPS.find((l) => l.ticker === ticker);
      return tituloLetra(letra ?? { ticker, tipo: ticker.startsWith("T") ? "BONCAP" : "LECAP", vencimiento: null, vf: null });
    }
    default: {
      const local = PANEL_LIDER[ticker] ?? ACCIONES_GENERAL[ticker];
      return tituloAccion({ ticker, nombre: local ?? CEDEARS[ticker]?.nombre ?? NOMBRES_CEDEARS[ticker] ?? null, tipo: local ? "accion" : "cedear", sector: CEDEARS[ticker]?.sector });
    }
  }
}

/** Como se lo busca, que no siempre es como se llama: la moneda es ether, pero la gente escribe "ethereum". */
const NOMBRE_CRIPTO: Record<string, string> = { BTC: "Bitcoin", ETH: "Ethereum" };

export function tituloCripto({ simbolo, nombre }: { simbolo: string; nombre: string }): TituloFicha {
  if (simbolo === "USDT" || simbolo === "USDC") {
    return {
      title: simbolo === "USDT" ? "Dólar cripto hoy: precio del USDT en pesos" : "USDC hoy: precio en pesos y dónde comprar",
      description: `A cuánto está hoy el ${simbolo} en pesos, en qué exchange sale más barato comprarlo, con las comisiones incluidas, y cuánta diferencia tiene con el dólar MEP.`,
    };
  }
  const n = NOMBRE_CRIPTO[simbolo] ?? nombre;
  return {
    title: `${n === simbolo ? n : `${n} (${simbolo})`} hoy: precio en dólares y pesos argentinos`,
    description: `Cotización de ${n} hoy en dólares y en pesos argentinos, en qué exchange sale más barato comprarlo, con las comisiones incluidas, gráfico y cuánto subió o bajó en el año.`,
  };
}

/** "NVDA (Nvidia)". Un nombre que ya trae paréntesis va con coma: "GOOGL (Alphabet, Google)". */
const conNombre = (ticker: string, nombre: string | null) => (nombre && nombre.toUpperCase() !== ticker ? `${ticker} (${nombre.replace(/ \((.+)\)$/, ", $1")})` : ticker);

/** "Nvidia (NVDA)", con el nombre adelante. "Alphabet (Google)" → "Alphabet, Google (GOOGL)". */
const conSigla = (ticker: string, nombre: string | null) => (nombre && nombre.toUpperCase() !== ticker ? `${nombre.replace(/ \((.+)\)$/, ", $1")} (${ticker})` : ticker);

export function tituloAccion({ ticker, nombre, tipo, sector }: { ticker: string; nombre: string | null; tipo: "cedear" | "accion"; sector?: string | null }): TituloFicha {
  if (tipo === "cedear") {
    const conTicker = conSigla(ticker, nombre);
    const etf = sector === "ETF";
    return {
      title: `${conTicker} hoy: ${etf ? "precio del CEDEAR" : "acción y CEDEAR"} en pesos`,
      description: `A cuánto está hoy ${conTicker}: precio del CEDEAR en pesos y ${etf ? "del ETF" : "de la acción"} en dólares, cuántos CEDEARs son ${etf ? "un ETF" : "una acción"}, gráfico, rendimiento y dónde comprarlo.`,
    };
  }
  const activo = conNombre(ticker, nombre);
  return {
    title: `${activo} hoy: cotización en pesos y dólares`,
    description: `Cuánto vale hoy la acción ${activo} en pesos y en dólares, con gráfico histórico, rendimiento, dónde comprarla y las últimas noticias.`,
  };
}

export function tituloBono({ ticker, nombre }: { ticker: string; nombre: string }, hoy: string = hoyAR()): TituloFicha {
  const def = bonoPorTicker.get(ticker);
  const pago = def ? proximoPago(def, hoy) : null;
  return {
    title: `Bono ${conNombre(ticker, nombre)} hoy: cotización, TIR y pagos`,
    description: `Precio del ${ticker} hoy en dólares (${ticker}D) y en pesos, y su rendimiento (TIR).${pago ? ` Próximo pago: ${fechaCorta(pago.fecha, true)}, ${dolares(pago.cupon.plus(pago.amortizacion).toNumber(), 2)} cada 100 nominales.` : ""} Calculadora de cobros y noticias.`,
  };
}

/** `vencimiento` y `vf` quedan en null solo si ese día fallan las fuentes y la letra es tan nueva que no está en la lista propia. */
export function tituloLetra({ ticker, tipo, vencimiento, vf }: { ticker: string; tipo: "LECAP" | "BONCAP"; vencimiento: string | null; vf: number | null }): TituloFicha {
  const cobro = vencimiento && vf ? `${tipo === "LECAP" ? "La" : "El"} ${ticker} vence el ${fechaCorta(vencimiento, true)} y paga ${pesos(vf, 2)} por cada 100 nominales. ` : "";
  return {
    title: `${tipo} ${ticker} hoy: tasa, precio y cuánto cobrás`,
    description: `${cobro}Cuánto rinde hoy, calculadora de cobro y comparación con la inflación y el plazo fijo.`,
  };
}
