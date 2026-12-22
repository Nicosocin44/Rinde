import { describe, expect, it } from "vitest";
import { sinReinvertir, type Activo, type Movimiento } from "@/lib/calculos";

/** Cuentas hechas a mano, con el MEP a $ 1.500 y hoy = 21/12/2026. */
const HOY = "2026-12-21";
const activos = new Map<string, Activo>(
  (
    [
      { id: "cedear:AAPL", tipo: "cedear", nombre: "Apple", moneda: "ARS" },
      { id: "bono:AL30", tipo: "bono", nombre: "AL30", moneda: "USD" },
      { id: "lecap:S30E7", tipo: "lecap", nombre: "LECAP S30E7", moneda: "ARS" },
      { id: "billetera:x", tipo: "billetera", nombre: "Billetera X", moneda: "ARS" },
    ] satisfies Activo[]
  ).map((a) => [a.id, a]),
);
let n = 0;
const mov = (activoId: string, fecha: string, tipo: Movimiento["tipo"], cantidad: string, precio: string, comision?: string): Movimiento => ({ id: String(++n), activoId, fecha, tipo, cantidad, precio, comision });
const calcular = (movs: Movimiento[]) => {
  const r = sinReinvertir(movs, activos, HOY, 1500);
  return r && { ars: r.ars.toNumber(), usd: r.usd.toNumber(), ultimo: r.ultimo };
};

describe("cobros sin reinvertir", () => {
  it("una venta, neta de comisión, más un dividendo", () => {
    // 10 × 30.000 − 1.500 = 298.500; + 12.000 = 310.500
    expect(calcular([mov("cedear:AAPL", "2026-12-10", "venta", "10", "30000", "1500"), mov("cedear:AAPL", "2026-12-15", "dividendo", "12000", "1")])).toEqual({ ars: 310_500, usd: 0, ultimo: "2026-12-15" });
  });

  it("lo que se compró después se resta; lo que se compró antes, no", () => {
    // Letra: 200.000 nominales × 120 / 100 = 240.000. 300.000 − 240.000 = 60.000.
    const venta = mov("cedear:AAPL", "2026-12-10", "venta", "10", "30000");
    expect(calcular([venta, mov("lecap:S30E7", "2026-12-11", "compra", "200000", "120")])?.ars).toBe(60_000);
    expect(calcular([venta, mov("lecap:S30E7", "2026-12-09", "compra", "200000", "120")])?.ars).toBe(300_000);
  });

  it("si se compró por más de lo cobrado, no queda nada (ni en negativo)", () => {
    expect(calcular([mov("cedear:AAPL", "2026-12-10", "venta", "1", "30000"), mov("billetera:x", "2026-12-10", "deposito", "500000", "1")])).toBeNull();
  });

  it("los dólares van aparte, y una compra usa primero lo cobrado en su moneda", () => {
    // Cupón de US$ 100 y venta de $ 300.000. Compra de AL30 por US$ 160: gasta los US$ 100 y US$ 60 × 1.500 = $ 90.000.
    const movs = [mov("bono:AL30", "2026-12-08", "cupon", "100", "1"), mov("cedear:AAPL", "2026-12-08", "venta", "10", "30000")];
    expect(calcular(movs)).toMatchObject({ ars: 300_000, usd: 100 });
    expect(calcular([...movs, mov("bono:AL30", "2026-12-09", "compra", "200", "80")])).toMatchObject({ ars: 210_000, usd: 0 });
  });

  it("no cuenta lo de hace más de 45 días ni lo que se sacó de una cuenta", () => {
    expect(calcular([mov("cedear:AAPL", "2026-11-06", "venta", "10", "30000")])).toBeNull();
    expect(calcular([mov("cedear:AAPL", "2026-11-07", "venta", "10", "30000")])?.ars).toBe(300_000);
    expect(calcular([mov("billetera:x", "2026-12-10", "retiro", "300000", "1")])).toBeNull();
  });
});
