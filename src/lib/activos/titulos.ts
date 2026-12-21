import { bonoPorTicker } from "@data/ar/bonos-usd";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";

/**
 * El título y la descripción de una ficha para Google. Arrancan con lo que la gente escribe al buscar ("cedear nvda",
 * "ggal cotización hoy", "bono al30"): el ticker, "hoy" y "cotización". No llevan el precio: Google los guarda por días
 * y mostraría un número viejo.
 */
export type TituloFicha = { title: string; description: string };

/**
 * El título de una ficha cuando ese día fallan las fuentes: sale de las listas propias. Sin esto, si Google pasaba justo
 * en ese momento, guardaba la página de AAPL con el título "Activo".
 */
export function tituloSinDatos(ticker: string, clase: "cripto" | "bono" | "lecap" | "accion"): TituloFicha {
  switch (clase) {
    case "cripto":
      return { title: `${ticker} hoy: precio en pesos y dólares`, description: `${ticker}: precio en pesos y en dólares, dónde comprarlo más barato, gráfico, rendimiento y noticias.` };
    case "bono":
      return tituloBono({ ticker, nombre: bonoPorTicker.get(ticker)?.nombre ?? ticker });
    case "lecap":
      return tituloLetra({ ticker, tipo: ticker.startsWith("T") ? "BONCAP" : "LECAP" });
    default: {
      const local = PANEL_LIDER[ticker] ?? ACCIONES_GENERAL[ticker];
      return tituloAccion({ ticker, nombre: local ?? CEDEARS[ticker]?.nombre ?? null, tipo: local ? "accion" : "cedear" });
    }
  }
}

/** "NVDA (Nvidia)". Un nombre que ya trae paréntesis va con coma: "GOOGL (Alphabet, Google)". */
const conNombre = (ticker: string, nombre: string | null) => (nombre && nombre.toUpperCase() !== ticker ? `${ticker} (${nombre.replace(/ \((.+)\)$/, ", $1")})` : ticker);

export function tituloAccion({ ticker, nombre, tipo }: { ticker: string; nombre: string | null; tipo: "cedear" | "accion" }): TituloFicha {
  const activo = conNombre(ticker, nombre);
  const cedear = tipo === "cedear";
  return {
    title: `${cedear ? "CEDEAR " : ""}${activo} hoy: cotización en pesos y dólares`,
    description: `Cuánto vale hoy ${cedear ? "el CEDEAR" : "la acción"} ${activo} en pesos y en dólares, con gráfico histórico, rendimiento, dónde ${cedear ? "comprarlo" : "comprarla"} y las últimas noticias.`,
  };
}

export function tituloBono({ ticker, nombre }: { ticker: string; nombre: string }): TituloFicha {
  return {
    title: `Bono ${conNombre(ticker, nombre)} hoy: cotización, TIR y pagos`,
    description: `Cotización del bono ${ticker} hoy en dólares y en pesos, con su TIR, paridad, duration, próximos pagos, calculadora de cobros y noticias.`,
  };
}

export function tituloLetra({ ticker, tipo }: { ticker: string; tipo: "LECAP" | "BONCAP" }): TituloFicha {
  return {
    title: `${tipo} ${ticker} hoy: tasa, precio y cuánto cobrás`,
    description: `Cuánto rinde hoy ${tipo === "LECAP" ? "la" : "el"} ${tipo} ${ticker}: TNA, TEA, precio, valor final, calculadora de cobro y comparación con la inflación y el plazo fijo.`,
  };
}
