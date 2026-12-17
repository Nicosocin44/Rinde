import { describe, expect, it } from "vitest";
import { BONOS_USD } from "@data/ar/bonos-usd";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { tituloAccion, tituloBono, tituloLetra, tituloSinDatos } from "@/lib/activos/titulos";

const nombreDe = (v: string | { nombre: string }) => (typeof v === "string" ? v : v.nombre);

describe("Los títulos de las fichas para Google", () => {
  it("arrancan con lo que se escribe al buscar: CEDEAR, el ticker, hoy y cotización", () => {
    expect(tituloAccion({ ticker: "NVDA", nombre: "Nvidia", tipo: "cedear" }).title).toBe("CEDEAR NVDA (Nvidia) hoy: cotización en pesos y dólares");
    expect(tituloAccion({ ticker: "GGAL", nombre: "Grupo Galicia", tipo: "accion" }).title).toBe("GGAL (Grupo Galicia) hoy: cotización en pesos y dólares");
    expect(tituloBono({ ticker: "AL30", nombre: "Bonar 2030" }).title).toBe("Bono AL30 (Bonar 2030) hoy: cotización, TIR y pagos");
    const letra = tituloLetra({ ticker: "S29E7", tipo: "LECAP", vencimiento: "2027-01-29", vf: 111.685 });
    expect(letra.title).toBe("LECAP S29E7 hoy: tasa, precio y cuánto cobrás");
    expect(letra.description.replace(/\s/g, " ")).toMatch(/^La S29E7 vence el 29 ene 2027 y paga \$ 111,69 por cada 100 nominales\./);
    expect(letra.description.length).toBeLessThanOrEqual(200);
  });

  it("sin nombre, o con un nombre igual al ticker, no se repite; y no quedan paréntesis dentro de paréntesis", () => {
    expect(tituloAccion({ ticker: "NBIS", nombre: null, tipo: "cedear" }).title).toBe("CEDEAR NBIS hoy: cotización en pesos y dólares");
    expect(tituloAccion({ ticker: "BYMA", nombre: "BYMA", tipo: "accion" }).title).toBe("BYMA hoy: cotización en pesos y dólares");
    expect(tituloAccion({ ticker: "GOOGL", nombre: "Alphabet (Google)", tipo: "cedear" }).title).toBe("CEDEAR GOOGL (Alphabet, Google) hoy: cotización en pesos y dólares");
  });

  it("si las fuentes fallan, el título sale igual de las listas propias (no dice \"Activo\")", () => {
    expect(tituloSinDatos("AAPL", "accion")).toEqual(tituloAccion({ ticker: "AAPL", nombre: "Apple", tipo: "cedear" }));
    expect(tituloSinDatos("GGAL", "accion").title).toMatch(/^GGAL \(/);
    expect(tituloSinDatos("AL30", "bono")).toEqual(tituloBono({ ticker: "AL30", nombre: "Bonar 2030" }));
    expect(tituloSinDatos("S29E7", "lecap").title).toBe("LECAP S29E7 hoy: tasa, precio y cuánto cobrás");
    expect(tituloSinDatos("T30J7", "lecap").title).toMatch(/^BONCAP T30J7/);
    expect(tituloSinDatos("USDT", "cripto").title).toBe("USDT hoy: precio en pesos y dólares");
  });

  it("cada ficha tiene un título distinto, y lo importante entra en lo que Google muestra (60 letras)", () => {
    const titulos = [
      ...Object.entries(CEDEARS).map(([ticker, v]) => tituloAccion({ ticker, nombre: nombreDe(v), tipo: "cedear" })),
      ...Object.entries({ ...PANEL_LIDER, ...ACCIONES_GENERAL }).map(([ticker, v]) => tituloAccion({ ticker, nombre: nombreDe(v), tipo: "accion" })),
      ...BONOS_USD.map(tituloBono),
    ];
    expect(new Set(titulos.map((t) => t.title)).size).toBe(titulos.length);
    for (const t of titulos) {
      expect(t.title.indexOf("cotización") + "cotización".length, t.title).toBeLessThanOrEqual(60);
      expect(t.description.length, t.description).toBeLessThanOrEqual(200);
    }
  });
});
