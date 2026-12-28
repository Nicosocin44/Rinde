import { describe, expect, it } from "vitest";
import { anualizar, d, evaluarMeta, serieTwr, twr, xirr, type Meta } from "@/lib/calculos";
import { brecha, cclContraSubyacente, costoCompra, gananciaArbitraje, producidoVenta, spread, tipoDeCambioImplicito } from "@/lib/calculos/dolar";
import { resolverTasa } from "@/lib/calculos/raices";

describe("dólar", () => {
  it("spread, costo de comprar y lo que recibís al vender", () => {
    expect(spread(1567, 1548).toNumber()).toBeCloseTo(19 / 1548, 12);
    expect(costoCompra(1000, 1567, 0.005).toNumber()).toBe(1_574_835);
    expect(costoCompra(1000, 1567, 0, 500).toNumber()).toBe(1_567_500);
    expect(producidoVenta(1000, 1548, 0.005, 100).toNumber()).toBe(1_540_160);
  });
  it("brecha, tipo de cambio implícito y CCL de un CEDEAR", () => {
    expect(brecha(1650, 1500).toNumber()).toBeCloseTo(0.1, 12);
    expect(tipoDeCambioImplicito(83_250, 50).toNumber()).toBe(1665);
    expect(cclContraSubyacente(17_500, 20, 200).toNumber()).toBe(1750);
  });
  it("arbitraje: sin comisiones gana la diferencia; con comisiones puede perder", () => {
    expect(gananciaArbitraje({ precioCompra: 100, precioVenta: 101, monto: 1000 }).toNumber()).toBeCloseTo(0.01, 12);
    // 101 × 0,99 − 1 = 98,99 contra 100 × 1,01 = 101.
    expect(gananciaArbitraje({ precioCompra: 100, precioVenta: 101, comisionCompra: 0.01, comisionVenta: 0.01, costosFijos: 1000, monto: 1000 }).toNumber()).toBeCloseTo(98.99 / 101 - 1, 12);
  });
});

describe("buscar una tasa", () => {
  it("si Newton se va de rango, la encuentra por bisección", () => {
    expect(resolverTasa((r) => r.minus(0.5).pow(3), { semilla: 9.9 })!.toNumber()).toBeCloseTo(0.5, 3);
    expect(resolverTasa((r) => (r.lt(2) ? d(-1) : d(1)))!.toNumber()).toBeCloseTo(2, 6);
  });
  it("sin solución o con números rotos devuelve null, no un número", () => {
    expect(resolverTasa((r) => r.pow(2).plus(1))).toBeNull();
    expect(resolverTasa(() => d(NaN))).toBeNull();
  });
});

describe("rendimiento de la cartera en los bordes", () => {
  it("duplicar en un año es 100 %; perder la mitad, −50 %", () => {
    expect(xirr([{ fecha: "2025-01-01", monto: -1000 }, { fecha: "2026-01-01", monto: 2000 }])!.toNumber()).toBeCloseTo(1, 6);
    expect(xirr([{ fecha: "2025-01-01", monto: -1000 }, { fecha: "2026-01-01", monto: 500 }])!.toNumber()).toBeCloseTo(-0.5, 6);
  });
  it("sin plata puesta, sin salida o todo el mismo día no hay tasa", () => {
    expect(xirr([])).toBeNull();
    expect(xirr([{ fecha: "2025-01-01", monto: -1000 }])).toBeNull();
    expect(xirr([{ fecha: "2025-01-01", monto: -1000 }, { fecha: "2025-06-01", monto: -500 }])).toBeNull();
    expect(xirr([{ fecha: "2025-01-01", monto: -1000 }, { fecha: "2025-01-01", monto: 1010 }])).toBeNull();
  });
  it("TWR: un aporte grande no infla el rendimiento, y una cartera vacía no da un número", () => {
    const puntos = [
      { fecha: "2026-01-01", valor: 1000, flujo: 1000 },
      { fecha: "2026-02-01", valor: 1100, flujo: 0 },
      { fecha: "2026-02-02", valor: 101_100, flujo: 100_000 },
    ];
    expect(twr(puntos)!.toNumber()).toBeCloseTo(0.1, 10);
    expect(twr([])).toBeNull();
    expect(serieTwr([]).length).toBe(0);
    expect(anualizar(0.1, 0)).toBeNull();
  });
});

describe("metas en los bordes: siempre números enteros de mostrar", () => {
  const base: Meta = { id: "m", nombre: "x", moneda: "ARS", objetivo: 1_000_000, fechaObjetivo: "2027-12-27", aporteMensual: 0, teaManual: null, lugar: null, creada: "2026-12-27", aportes: [], ajustes: [] };
  const billetera = { id: "b", nombre: "B", tipo: "billetera", tea: 0.3 };
  const casos: [string, Partial<Meta>][] = [
    ["un monto gigante", { objetivo: 1e12, aportes: [{ id: "1", fecha: "2026-12-27", monto: 1e12, instrumento: billetera }] }],
    ["un peso", { objetivo: 1 }],
    ["la fecha ya pasó", { fechaObjetivo: "2020-01-01" }],
    ["la fecha es hoy", { fechaObjetivo: "2026-12-27" }],
    ["una fecha a 50 años", { fechaObjetivo: "2076-12-27" }],
    ["sacó más de lo que puso", { aportes: [{ id: "1", fecha: "2026-12-01", monto: 100, instrumento: billetera }, { id: "2", fecha: "2026-12-02", monto: -5000, instrumento: billetera }] }],
    ["plata puesta en 1990", { aportes: [{ id: "1", fecha: "1990-01-01", monto: 1000, instrumento: billetera }] }],
  ];
  it.each(casos)("%s", (_, cambio) => {
    const e = evaluarMeta({ ...base, ...cambio }, { teaReferencia: 0.3, inflacionMensual: 0.02 }, "2026-12-27");
    for (const [campo, v] of Object.entries(e)) if (typeof v === "number") expect(Number.isFinite(v), `${campo} = ${v}`).toBe(true);
    expect(e.saldo).toBeGreaterThanOrEqual(0);
    expect(e.avance).toBeGreaterThanOrEqual(0);
    expect(e.avance).toBeLessThanOrEqual(1);
    expect(e.aporteNecesario).toBeGreaterThanOrEqual(0);
  });
});
