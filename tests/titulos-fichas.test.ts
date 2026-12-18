import { describe, expect, it } from "vitest";
import { BONOS_USD } from "@data/ar/bonos-usd";
import { NOMBRES_CEDEARS } from "@data/ar/cedears-nombres";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { tituloAccion, tituloBono, tituloCripto, tituloLetra, tituloSinDatos } from "@/lib/activos/titulos";
import { CRIPTOS } from "@/lib/fichas-del-sitio";

const nombreDe = (v: string | { nombre: string }) => (typeof v === "string" ? v : v.nombre);

describe("Los títulos de las fichas para Google", () => {
  it("arrancan con lo que se escribe al buscar: el nombre en las de afuera, el ticker en las de acá", () => {
    expect(tituloAccion({ ticker: "NVDA", nombre: "Nvidia", tipo: "cedear" }).title).toBe("Nvidia (NVDA) hoy: acción y CEDEAR en pesos");
    expect(tituloAccion({ ticker: "SPY", nombre: "ETF S&P 500", tipo: "cedear", sector: "ETF" }).title).toBe("ETF S&P 500 (SPY) hoy: precio del CEDEAR en pesos");
    expect(tituloAccion({ ticker: "GGAL", nombre: "Grupo Galicia", tipo: "accion" }).title).toBe("GGAL (Grupo Galicia) hoy: cotización en pesos y dólares");
    expect(tituloBono({ ticker: "AL30", nombre: "Bonar 2030" }).title).toBe("Bono AL30 (Bonar 2030) hoy: cotización, TIR y pagos");
    expect(tituloCripto({ simbolo: "BTC", nombre: "Bitcoin" }).title).toBe("Bitcoin (BTC) hoy: precio en dólares y pesos argentinos");
    expect(tituloCripto({ simbolo: "ETH", nombre: "Ether" }).title).toMatch(/^Ethereum \(ETH\) hoy/);
    expect(tituloCripto({ simbolo: "USDT", nombre: "Tether (USDT)" }).title).toBe("Dólar cripto hoy: precio del USDT en pesos");
    const letra = tituloLetra({ ticker: "S29E7", tipo: "LECAP", vencimiento: "2027-01-29", vf: 111.685 });
    expect(letra.title).toBe("LECAP S29E7 hoy: tasa, precio y cuánto cobrás");
    expect(letra.description.replace(/\s/g, " ")).toMatch(/^La S29E7 vence el 29 ene 2027 y paga \$ 111,69 por cada 100 nominales\./);
    expect(letra.description.length).toBeLessThanOrEqual(200);
  });

  it("la descripción de un bono dice cuándo y cuánto paga, y al día siguiente del pago pasa al próximo", () => {
    const de = (hoy: string) => tituloBono({ ticker: "AL30", nombre: "Bonar 2030" }, hoy).description.replace(/\s/g, " ");
    expect(de("2026-12-17")).toContain("Próximo pago: 9 ene 2027, US$ 8,24 cada 100 nominales.");
    expect(de("2027-01-09")).toContain("9 ene 2027");
    expect(de("2027-01-10")).toContain("Próximo pago: 9 jul 2027, US$ 8,21 cada 100 nominales.");
    expect(de("2030-07-10")).not.toContain("Próximo pago");
  });

  it("sin nombre, o con un nombre igual al ticker, no se repite; y no quedan paréntesis dentro de paréntesis", () => {
    expect(tituloAccion({ ticker: "ZZZZ", nombre: null, tipo: "cedear" }).title).toBe("ZZZZ hoy: acción y CEDEAR en pesos");
    expect(tituloAccion({ ticker: "BYMA", nombre: "BYMA", tipo: "accion" }).title).toBe("BYMA hoy: cotización en pesos y dólares");
    expect(tituloAccion({ ticker: "GOOGL", nombre: "Alphabet (Google)", tipo: "cedear" }).title).toBe("Alphabet, Google (GOOGL) hoy: acción y CEDEAR en pesos");
  });

  it("si las fuentes fallan, el título sale igual de las listas propias (no dice \"Activo\")", () => {
    expect(tituloSinDatos("AAPL", "accion")).toEqual(tituloAccion({ ticker: "AAPL", nombre: "Apple", tipo: "cedear" }));
    expect(tituloSinDatos("SPY", "accion").title).toContain("precio del CEDEAR");
    expect(tituloSinDatos("ARM", "accion").title).toBe("Arm Holdings (ARM) hoy: acción y CEDEAR en pesos");
    expect(tituloSinDatos("FSLR", "accion").title).toBe("First Solar (FSLR) hoy: acción y CEDEAR en pesos");
    expect(tituloSinDatos("GGAL", "accion").title).toMatch(/^GGAL \(/);
    expect(tituloSinDatos("AL30", "bono")).toEqual(tituloBono({ ticker: "AL30", nombre: "Bonar 2030" }));
    expect(tituloSinDatos("S29E7", "lecap").title).toBe("LECAP S29E7 hoy: tasa, precio y cuánto cobrás");
    expect(tituloSinDatos("T30J7", "lecap").title).toMatch(/^BONCAP T30J7/);
    expect(tituloSinDatos("USDT", "cripto")).toEqual(tituloCripto({ simbolo: "USDT", nombre: "Tether (USDT)" }));
    expect(tituloSinDatos("BTC", "cripto")).toEqual(tituloCripto({ simbolo: "BTC", nombre: "Bitcoin" }));
  });

  it("cada ficha tiene un título distinto, y lo importante entra en lo que Google muestra (60 letras)", () => {
    const titulos = [
      ...Object.entries(CEDEARS).map(([ticker, v]) => tituloAccion({ ticker, nombre: nombreDe(v), tipo: "cedear", sector: v.sector })),
      ...Object.entries(NOMBRES_CEDEARS).map(([ticker, nombre]) => tituloAccion({ ticker, nombre, tipo: "cedear" })),
      ...Object.entries({ ...PANEL_LIDER, ...ACCIONES_GENERAL }).map(([ticker, v]) => tituloAccion({ ticker, nombre: nombreDe(v), tipo: "accion" })),
      ...BONOS_USD.map((b) => tituloBono(b)),
      ...CRIPTOS.map((simbolo) => tituloCripto({ simbolo, nombre: simbolo })),
    ];
    expect(new Set(titulos.map((t) => t.title)).size).toBe(titulos.length);
    for (const t of titulos) {
      const clave = ["cotización", "CEDEAR", "precio"].find((c) => t.title.includes(c))!;
      expect(t.title.indexOf(clave) + clave.length, t.title).toBeLessThanOrEqual(60);
      expect(t.description.length, t.description).toBeLessThanOrEqual(200);
    }
  });
});
