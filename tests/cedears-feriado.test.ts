import { describe, expect, it } from "vitest";
import { ruedaAnterior } from "@/lib/data/freshness";
import { normalizarCedears } from "@/lib/data/servicios/mercados";

describe("De qué rueda son los precios", () => {
  const feriados = new Set(["2026-11-23"]);
  const rueda = (ahora: string, conVolumen = true) => ruedaAnterior(conVolumen, new Date(ahora), feriados);

  it("con el mercado abierto o ya cerrado, la de hoy", () => {
    expect(rueda("2026-12-17T11:05:00-03:00")).toBeNull();
    expect(rueda("2026-12-17T18:30:00-03:00")).toBeNull();
    expect(rueda("2026-12-17T23:59:00-03:00")).toBeNull();
  });

  it("de madrugada, la de ayer, aunque data912 siga trayendo el volumen", () => {
    expect(rueda("2026-12-17T00:31:00-03:00")).toBe("2026-12-16");
    expect(rueda("2026-12-17T10:40:00-03:00")).toBe("2026-12-16");
  });

  it("el fin de semana y los feriados, la del último día hábil", () => {
    expect(rueda("2026-12-19T00:31:00-03:00")).toBe("2026-12-18");
    expect(rueda("2026-12-20T15:00:00-03:00", false)).toBe("2026-12-18");
    expect(rueda("2026-11-23T15:00:00-03:00", false)).toBe("2026-11-20");
    expect(rueda("2026-11-24T08:00:00-03:00")).toBe("2026-11-20");
  });
});

/** Un feriado (23/11/2026), data912 trae todos los CEDEARs con volumen 0: la tabla no puede quedar vacía. */
describe("CEDEARs sin rueda", () => {
  const fila = (symbol: string, v: number) => ({ symbol, px_bid: null, px_ask: null, v, q_op: null, c: 1000, pct_change: 1 });
  it("con rueda, solo los que operaron hoy", () => {
    const r = normalizarCedears([fila("AAPL", 0), fila("MSFT", 5000)], [], new Map());
    expect(r.map((c) => c.ticker)).toEqual(["MSFT"]);
  });
  it("sin rueda, el último cierre de los CEDEARs conocidos (no los cientos que nunca operan)", () => {
    const r = normalizarCedears([fila("AAPL", 0), fila("MSFT", 0), fila("ZZZQ", 0)], [], new Map());
    expect(r.map((c) => c.ticker).sort()).toEqual(["AAPL", "MSFT"]);
  });
});
