import { describe, expect, it } from "vitest";
import { BONOS_USD } from "@data/ar/bonos-usd";
import { NOMBRES_CEDEARS } from "@data/ar/cedears-nombres";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { RATIOS_CEDEARS } from "@data/ar/ratios-cedears";
import { TICKER_EEUU_DE_CEDEAR } from "@data/ar/sec";
import { claseDeFicha } from "@/lib/data/servicios/fichas";
import { CRIPTOS, fichasDelSitio, indiceAcciones, indiceCedears, tickerOficial } from "@/lib/fichas-del-sitio";

const HOY = "2026-12-04";

describe("Mapa del sitio: las fichas de los activos", () => {
  const fichas = fichasDelSitio(HOY);

  it("están todas las listas de la web: CEDEARs, acciones, bonos, cripto y LECAPs", () => {
    for (const t of ["AAPL", "BRKB", "DISN", "GGAL", "YPFD", "MOLI", "AL30", "GD46", "BTC", "USDC", "T15E7", "T30J7"]) expect(fichas).toContain(t);
    expect(fichas.length).toBeGreaterThan(340);
  });

  it("están los CEDEARs que se operan seguido aunque no sean de la lista curada", () => {
    for (const t of ["MU", "ASML", "IBM", "NBIS", "SMH", "BA.C", "TEN"]) expect(fichas).toContain(t);
  });

  it("no entran las especies en dólares: son el mismo CEDEAR", () => {
    for (const t of ["GOGLD", "GOGLC", "ALAD", "B.D", "AAPLD"]) expect(fichas).not.toContain(t);
  });

  it("ninguna se repite y cada una ya está en su dirección oficial", () => {
    expect(new Set(fichas).size).toBe(fichas.length);
    for (const t of fichas) {
      expect(t).toMatch(/^[A-Z0-9]{1,10}(\.[A-Z])?$/);
      expect(tickerOficial(t)).toBe(t);
    }
  });

  it("cada dirección abre una ficha que la web conoce", () => {
    for (const t of fichas) {
      const conocida = claseDeFicha(t) !== null || t in CEDEARS || t in NOMBRES_CEDEARS || t in PANEL_LIDER || t in ACCIONES_GENERAL;
      expect(conocida, t).toBe(true);
    }
  });

  it("Berkshire entra una sola vez, con el ticker de BYMA (BRKB, no BRK.B)", () => {
    expect(fichas).not.toContain("BRK.B");
    expect(fichas.filter((t) => t.startsWith("BRK"))).toEqual(["BRKB"]);
  });

  it("las LECAPs vencidas quedan afuera y las nuevas de la curva del día entran", () => {
    expect(fichas).not.toContain("S30N6"); // venció el 30/11
    const conCurva = fichasDelSitio(HOY, [
      { ticker: "S15E7", vencimiento: "2027-01-15" },
      { ticker: "S03D6", vencimiento: "2026-12-03" },
      { ticker: "T15E7", vencimiento: "2027-01-15" },
    ]);
    expect(conCurva).toContain("S15E7");
    expect(conCurva).not.toContain("S03D6");
    expect(conCurva.filter((t) => t === "T15E7")).toHaveLength(1);
  });

  it("la cuenta cierra: cada lista entra entera (menos el BRK.B repetido) y nada más", () => {
    const vigentes = fichas.filter((t) => claseDeFicha(t) === "lecap");
    const esperadas = Object.keys(CEDEARS).length - 1 + Object.keys(NOMBRES_CEDEARS).length + Object.keys(PANEL_LIDER).length + Object.keys(ACCIONES_GENERAL).length + BONOS_USD.length + CRIPTOS.length + vigentes.length;
    expect(fichas.length).toBe(esperadas);
  });
});

describe("Los índices de la A a la Z: ninguna ficha del mapa queda sin un link", () => {
  it("cada CEDEAR y cada acción del mapa está en su índice", () => {
    const enIndices = new Set([...indiceCedears(), ...indiceAcciones()].map((f) => f.ticker));
    const otras = new Set<string>([...BONOS_USD.map((b) => b.ticker), ...CRIPTOS]);
    const sinLink = fichasDelSitio(HOY).filter((t) => claseDeFicha(t) !== "lecap" && !otras.has(t) && !enIndices.has(t));
    expect(sinLink).toEqual([]);
  });

  it("suma los que cotizan hoy, sin repetir y sin los que no tienen nombre", () => {
    const fichas = indiceCedears([
      { ticker: "ZZZZ", nombre: "Uno nuevo" },
      { ticker: "NBIS", nombre: "Nebius" },
      { ticker: "AAPL", nombre: "Apple Inc." },
      { ticker: "XXXX", nombre: null },
    ]);
    expect(fichas).toContainEqual({ ticker: "ZZZZ", nombre: "Uno nuevo" });
    expect(fichas.filter((f) => f.ticker === "NBIS")).toEqual([{ ticker: "NBIS", nombre: "Nebius Group" }]);
    expect(fichas.filter((f) => f.ticker === "AAPL")).toEqual([{ ticker: "AAPL", nombre: "Apple" }]);
    expect(fichas.some((f) => f.ticker === "XXXX")).toBe(false);
  });

  it("va por nombre", () => {
    const nombres = indiceAcciones().map((f) => f.nombre);
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, "es")));
  });
});

describe("Los nombres de los CEDEARs que no están en la lista curada", () => {
  const tickers = Object.keys(NOMBRES_CEDEARS);

  it("cada uno es un CEDEAR del listado oficial de BYMA", () => {
    // EMBJ (Embraer) y CORN empezaron a operar después del listado del 30/11/2026.
    expect(tickers.filter((t) => !(t in RATIOS_CEDEARS))).toEqual(["CORN", "EMBJ"]);
  });

  it("ninguno está en las dos listas ni comparte el nombre con otro", () => {
    expect(tickers.filter((t) => t in CEDEARS)).toEqual([]);
    // BRK.B es Berkshire otra vez, con el ticker de Estados Unidos.
    const curados = Object.entries(CEDEARS).filter(([t]) => t !== "BRK.B");
    const nombres = [...curados.map(([, c]) => c.nombre), ...Object.values(NOMBRES_CEDEARS)];
    expect(nombres.filter((n, i) => nombres.indexOf(n) !== i)).toEqual([]);
  });

  it("los que en Estados Unidos tienen el código de otra empresa van con el suyo", () => {
    expect(NOMBRES_CEDEARS.TEN).toBe("Tenaris");
    expect(TICKER_EEUU_DE_CEDEAR.TEN).toBe("TS");
    expect(NOMBRES_CEDEARS.TXR).toBe("Ternium");
    expect(TICKER_EEUU_DE_CEDEAR.TXR).toBe("TX");
  });
});

describe("La dirección oficial de una ficha", () => {
  it("es en mayúsculas", () => {
    expect(tickerOficial("ggal")).toBe("GGAL");
    expect(tickerOficial("al30")).toBe("AL30");
    expect(tickerOficial("btc")).toBe("BTC");
  });

  it("usa el ticker de BYMA cuando la ficha también abre con el de Estados Unidos", () => {
    expect(tickerOficial("BRK.B")).toBe("BRKB");
    expect(tickerOficial("brk.b")).toBe("BRKB");
  });

  it("no inventa tickers: un punto que no corresponde a un CEDEAR conocido queda como está", () => {
    expect(tickerOficial("XYZ.A")).toBe("XYZ.A");
  });
});
