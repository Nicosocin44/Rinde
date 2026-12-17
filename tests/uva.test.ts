import { describe, expect, it } from "vitest";
import { inflacionQueIguala, interesPlazoFijo, mesQueAjusta, plazoFijoUva, proyectarUva, subaDelDolarQueIguala, sumarDias, tramosUva } from "@/lib/calculos";
import { armarBancosEnDolares, armarBancosUva, armarPlazoFijoDolares, armarUva } from "@/lib/data/servicios/depositos";

// Valores que publicó el BCRA (variable 31), consultados el 17/12/2026.
const UVA = { oct15: 2156.58, nov15: 2196.12, dic15: 2245.53, dic17: 2248.24, ene15: 2279.77 };

describe("UVA: proyección", () => {
  it("cada tramo va del 16 al 15 y vale una inflación mensual", () => {
    expect(tramosUva("2026-11-15", "2026-12-15").toNumber()).toBe(1);
    expect(tramosUva("2026-10-15", "2027-01-15").toNumber()).toBe(3);
    expect(tramosUva("2026-12-15", "2026-12-17").toNumber()).toBeCloseTo(2 / 31, 12);
    expect(tramosUva("2026-12-17", "2027-01-20").toNumber()).toBeCloseTo(29 / 31 + 5 / 31, 12);
    expect(tramosUva("2026-12-17", "2026-12-17").toNumber()).toBe(0);
  });

  it("con la inflación que informó el INDEC da la UVA que publicó el BCRA (redondeo del IPC: menos de 0,1 %)", () => {
    // Octubre, 2,2 %: del 16 de noviembre al 15 de diciembre. Noviembre, 1,5 %: del 16 de diciembre al 15 de enero.
    expect(proyectarUva({ fecha: "2026-11-15", valor: UVA.nov15 }, "2026-12-15", 0.022).div(UVA.dic15).minus(1).abs().toNumber()).toBeLessThan(0.001);
    expect(proyectarUva({ fecha: "2026-12-15", valor: UVA.dic15 }, "2027-01-15", 0.015).div(UVA.ene15).minus(1).abs().toNumber()).toBeLessThan(0.001);
    // Y en el medio del tramo: el 17 de diciembre.
    expect(proyectarUva({ fecha: "2026-12-15", valor: UVA.dic15 }, "2026-12-17", 0.015).div(UVA.dic17).minus(1).abs().toNumber()).toBeLessThan(0.001);
  });

  it("qué inflación la mueve cada día", () => {
    expect([mesQueAjusta("2026-12-17"), mesQueAjusta("2026-12-15"), mesQueAjusta("2027-01-15"), mesQueAjusta("2027-01-16")]).toEqual(["2026-11", "2026-10", "2026-11", "2026-12"]);
  });
});

describe("Plazo fijo UVA", () => {
  it("ajusta el capital y paga el interés sobre el capital ya ajustado", () => {
    const r = plazoFijoUva(1_000_000, 2000, 2100, 0.01, 180);
    expect([r.ajuste.toFixed(2), r.interes.toFixed(2), r.total.toFixed(2)]).toEqual(["50000.00", "5178.08", "1055178.08"]);
  });

  it("con la inflación que iguala, los dos cobran lo mismo", () => {
    const inicial = { fecha: "2026-12-17", valor: UVA.dic17 };
    const ultima = { fecha: "2027-01-15", valor: UVA.ene15 };
    for (const dias of [90, 180, 365]) {
      const pi = inflacionQueIguala({ inicial, ultima, dias, tnaTradicional: 0.22, tnaExtra: 0.01 })!;
      const fin = proyectarUva(ultima, sumarDias(inicial.fecha, dias), pi);
      expect(plazoFijoUva(1_000_000, inicial.valor, fin, 0.01, dias).total.toNumber()).toBeCloseTo(1_000_000 + interesPlazoFijo(1_000_000, 0.22, dias).toNumber(), 4);
    }
    expect(inflacionQueIguala({ inicial, ultima, dias: 20, tnaTradicional: 0.22, tnaExtra: 0 })).toBeNull();
  });

  it("la UVA de hoy y la última publicada; sin la de hoy, error", () => {
    const serie = [{ fecha: "2025-12-17", valor: 1700 }, { fecha: "2026-12-17", valor: UVA.dic17 }, { fecha: "2027-01-15", valor: UVA.ene15 }];
    const u = armarUva(serie, "2026-12-17");
    expect(u.hoy.valor).toBe(UVA.dic17);
    expect(u.ultima.fecha).toBe("2027-01-15");
    expect(u.interanual).toBeCloseTo(0.3225, 4);
    expect(() => armarUva([serie[0]!], "2026-12-17")).toThrow();
  });
});

describe("Plazo fijo en dólares", () => {
  const serie = (valores: number[]) => valores.map((valor, i) => ({ fecha: `2026-12-${String(i + 1).padStart(2, "0")}`, valor }));

  it("promedia los últimos cinco días informados y descarta tasas imposibles", () => {
    const r = armarPlazoFijoDolares(serie([9, 0.99, 1.01, 1.02, 0.92, 0.86]), serie([9, 2.02, 1.74, 2.93, 1.57, 1.73, 0, 40]));
    expect(r.hasta59).toBeCloseTo(0.0096, 10);
    expect(r.desde60).toBeCloseTo(0.01998, 10);
    expect(r.periodo).toEqual({ desde: "2026-12-02", hasta: "2026-12-06" });
    expect(r.meses).toHaveLength(1);
    expect(() => armarPlazoFijoDolares([], [])).toThrow();
  });

  it("cuánto tiene que subir el dólar para empatar con el de pesos: 24 % contra 2 % a 30 días → 1,81 %", () => {
    expect(subaDelDolarQueIguala(0.24, 0.02, 30).toNumber()).toBeCloseTo(0.018052, 5);
    expect(subaDelDolarQueIguala(0.02, 0.02, 90).toNumber()).toBe(0);
  });
});

describe("las tasas de cada banco en dólares y en UVA", () => {
  const tramo = (min: number, max: number | null, tna: number, tea: number) => ({ plazoMinDias: min, plazoMaxDias: max, tna, tea });

  it("en dólares: un banco por fila, el empate a 30 días se resuelve con el plazo que sigue y sin tasas imposibles", () => {
    const r = armarBancosEnDolares([
      { entidad: "BANCO DEL SOL S.A.", tasas: [tramo(30, 30, 0.0125, 0.0126), tramo(60, 60, 0.015, 0.0151), tramo(365, 365, 0.3, 0.3)] },
      // Banco Provincia, igual que en su tarifario oficial del 04/09/2026.
      { entidad: "BANCO DE LA PROVINCIA DE BUENOS AIRES", tasas: [tramo(30, 30, 0.0125, 0.0126), tramo(60, 60, 0.0175, 0.0176), tramo(365, 365, 0.0425, 0.0425)] },
      { entidad: "BRUBANK S.A.U.", tasas: [tramo(30, 30, 0, 0)] },
    ]);
    expect(r.map((b) => b.banco)).toEqual(["Banco Provincia", "Banco del Sol"]);
    expect(r[0]!.porPlazo).toEqual({ 30: 0.0125, 60: 0.0175, 365: 0.0425 });
    expect(r[1]!.porPlazo).toEqual({ 30: 0.0125, 60: 0.015 });
  });

  it("en UVA: usa el tramo que cubre cada plazo y descarta una TNA que no coincide con su TEA", () => {
    const r = armarBancosUva(
      [{ entidad: "Banco de la Nación Argentina", tasas: [tramo(90, 119, 0.0225, 0.0227), tramo(180, 269, 0.0275, 0.0277), tramo(360, 449, 0.0325, 0.0325)] }],
      [
        { entidad: "Banco del Sol", ...tramo(90, 90, 0.001, 0.005), tnaPrecancelacion: 0.1 },
        { entidad: "Banco del Sol", ...tramo(365, 365, 0.0175, 0.0175), tnaPrecancelacion: 0.1 },
        { entidad: "Banco de la Provincia de Buenos Aires", ...tramo(90, null, 0.01, 0.01), tnaPrecancelacion: 0.1 },
      ],
    );
    expect(r.map((b) => [b.banco, b.porPlazo, b.corte])).toEqual([
      ["Banco Nación", { 90: 0.0225, 180: 0.0275, 365: 0.0325 }, false],
      ["Banco Provincia", { 90: 0.01, 180: 0.01, 365: 0.01 }, { tna: 0.1 }],
      ["Banco del Sol", { 365: 0.0175 }, { tna: 0.1 }],
    ]);
  });
});
