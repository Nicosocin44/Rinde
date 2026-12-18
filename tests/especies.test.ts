import { describe, expect, it } from "vitest";
import { especiesEnDolares } from "@/lib/activos/especies";
import { normalizarAcciones, normalizarCedears } from "@/lib/data/servicios/mercados";
import { tickerOficial } from "@/lib/fichas-del-sitio";

/** Precios reales de data912, del 16/12/2026. */
const CEDEARS = Object.entries({
  AAPL: 28760, AAPLD: 17.6, AAPLC: 16.5, GOOGL: 8030, GOGLD: 4.93, GOGLC: 4.66, ALAB: 8280, ALAD: 5.09, "AKO.B": 49200, AKOBD: 31,
  B: 29520, "B.D": 18, "B.C": 17.02, BA: 10900, BAD: 6.57, BAC: 6.27, "BA.C": 19630, "BA.CD": 11.98,
  BB: 6645, "BB.D": 4, BBD: 4140, BBDD: 2.495, BBDC: 2.36, BBDC3: 3785, BBDCD: 2.6, PETR3: 13250, PETRD: 8, VALE3: 25000, VAL3D: 14.8,
  AMD: 79600, AMX: 41000, GLD: 11720, CRWD: 5175, ELPC: 54675, ELPCD: 33, HWM: 7910, HWMC: 239,
});
const ACCIONES = Object.entries({ TGNO4: 2835, TGN4D: 1.695, TGSU2: 7650, TGSUD: 4.64, TECO2: 3857.5, TECOD: 2.315, BMA: 10130, "BMA.D": 6.18, YPFD: 5920, YPFDD: 3.6, CARC: 17.05, CRES: 2500, COME: 36.9 });
const panel = (filas: [string, number][]) => filas.map(([symbol, c]) => ({ symbol, c, px_bid: null, px_ask: null, v: 100, q_op: 10, pct_change: 1 }));

describe("especies en dólares de BYMA", () => {
  const cedears = especiesEnDolares(panel(CEDEARS));
  const acciones = especiesEnDolares(panel(ACCIONES));

  it("el ticker más la letra, con o sin punto", () => {
    for (const [d, p] of [["AAPLD", "AAPL"], ["AAPLC", "AAPL"], ["B.D", "B"], ["B.C", "B"], ["BAC", "BA"], ["BA.CD", "BA.C"], ["BBDC", "BBD"], ["ELPCD", "ELPC"]]) expect(cedears.get(d!), d).toBe(p);
    expect(acciones.get("YPFDD")).toBe("YPFD");
    expect(acciones.get("BMA.D")).toBe("BMA");
  });

  it("con un carácter menos, cuando no entra", () => {
    for (const [d, p] of [["GOGLD", "GOOGL"], ["GOGLC", "GOOGL"], ["ALAD", "ALAB"], ["AKOBD", "AKO.B"], ["PETRD", "PETR3"], ["VAL3D", "VALE3"], ["BBDCD", "BBDC3"]]) expect(cedears.get(d!), d).toBe(p);
    for (const [d, p] of [["TGN4D", "TGNO4"], ["TGSUD", "TGSU2"], ["TECOD", "TECO2"]]) expect(acciones.get(d!), d).toBe(p);
  });

  it("los que cotizan en pesos y terminan en D o C no son especies", () => {
    // BBD es Banco Bradesco, no BlackBerry en dólares: antes no aparecía en la tabla.
    for (const t of ["BBD", "BA.C", "AMD", "GLD", "CRWD", "ELPC"]) expect(cedears.has(t), t).toBe(false);
    for (const t of ["YPFD", "CARC"]) expect(acciones.has(t), t).toBe(false);
  });

  it("dos activos parecidos con precios del mismo orden no se confunden", () => {
    expect(especiesEnDolares([{ symbol: "XYAB", c: 9000 }, { symbol: "XYAD", c: 5000 }]).size).toBe(0);
    expect(especiesEnDolares([{ symbol: "XYAB", c: 9000 }, { symbol: "XYAD", c: null }]).size).toBe(0);
  });

  it("no llegan a las tablas: ahí los precios son en pesos", () => {
    const tablaCedears = normalizarCedears(panel(CEDEARS), [], new Map());
    expect(tablaCedears.map((c) => c.ticker).sort()).toEqual(["AAPL", "AKO.B", "ALAB", "AMD", "AMX", "B", "BA", "BA.C", "BB", "BBD", "BBDC3", "CRWD", "ELPC", "GLD", "GOOGL", "HWM", "PETR3", "VALE3"]);
    expect(normalizarAcciones(panel(ACCIONES)).map((a) => a.ticker).sort()).toEqual(["BMA", "CARC", "COME", "CRES", "TECO2", "TGNO4", "TGSU2", "YPFD"]);
  });

  it("/activo/BAC abre Bank of America", () => {
    expect(tickerOficial("BAC")).toBe("BA.C");
    expect(tickerOficial("bac")).toBe("BA.C");
    expect(tickerOficial("BA")).toBe("BA");
  });
});
