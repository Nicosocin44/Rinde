import { describe, expect, it } from "vitest";
import { masMovidos } from "@/lib/rankings/movidos";

const x = (ticker: string, variacion: number | null, volumen: number) => ({ ticker, nombre: null, precio: 100, variacion, volumen });

describe("Lo que más se movió hoy", () => {
  it("ordena las subas de mayor a menor y las bajas de la más fuerte a la más suave", () => {
    const r = masMovidos([x("A", 0.01, 10), x("B", 0.05, 10), x("C", -0.02, 10), x("D", -0.08, 10)]);
    expect(r.suben.map((m) => m.ticker)).toEqual(["B", "A"]);
    expect(r.bajan.map((m) => m.ticker)).toEqual(["D", "C"]);
  });
  it("mira solo los más operados: una suba enorme sin volumen no aparece", () => {
    const r = masMovidos([x("LIQ", 0.02, 1_000), x("LIQ2", -0.01, 900), x("RARO", 0.4, 1)], { masOperados: 2 });
    expect(r.suben.map((m) => m.ticker)).toEqual(["LIQ"]);
    expect(r.bajan.map((m) => m.ticker)).toEqual(["LIQ2"]);
  });
  it("deja afuera los que no cambiaron, los que no tienen variación y los que no operaron", () => {
    const r = masMovidos([x("CERO", 0, 10), x("NULO", null, 10), x("SINVOL", 0.1, 0), x("NAN", Number.NaN, 10)]);
    expect(r).toEqual({ suben: [], bajan: [] });
  });
  it("respeta la cantidad pedida", () => {
    const r = masMovidos([1, 2, 3, 4, 5, 6].map((n) => x(`T${n}`, n / 100, 10)), { cantidad: 3 });
    expect(r.suben.map((m) => m.ticker)).toEqual(["T6", "T5", "T4"]);
  });
});
