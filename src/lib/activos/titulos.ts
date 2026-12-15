/**
 * El título y la descripción de una ficha para Google. Arrancan con lo que la gente escribe al buscar ("cedear nvda",
 * "ggal cotización hoy", "bono al30"): el ticker, "hoy" y "cotización". No llevan el precio: Google los guarda por días
 * y mostraría un número viejo.
 */
export type TituloFicha = { title: string; description: string };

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
