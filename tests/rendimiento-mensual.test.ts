import { describe, expect, it } from "vitest";
import { finDeMes, finesDeMes, rendimientosMensuales, twr, type PuntoValuacion } from "@/lib/calculos";

const p = (fecha: string, valor: number, flujo = 0): PuntoValuacion => ({ fecha, valor, flujo });
const numeros = (ps: PuntoValuacion[]) => rendimientosMensuales(ps).map((m) => ({ ...m, rendimiento: m.rendimiento?.toNumber() ?? null }));

describe("fines de mes", () => {
  it("el último día de cada mes, con los bisiestos", () => {
    expect(finDeMes("2026-02-10")).toBe("2026-02-28");
    expect(finDeMes("2028-02-10")).toBe("2028-02-29");
    expect(finDeMes("2026-12-05")).toBe("2026-12-31");
    expect(finDeMes("2026-04-30")).toBe("2026-04-30");
  });

  it("los fines de mes entre dos fechas (sin incluir la última)", () => {
    expect(finesDeMes("2026-01-15", "2026-03-31")).toEqual(["2026-01-31", "2026-02-28"]);
    expect(finesDeMes("2026-01-31", "2026-02-01")).toEqual(["2026-01-31"]);
    expect(finesDeMes("2026-03-10", "2026-03-20")).toEqual([]);
    expect(finesDeMes("2025-11-03", "2026-01-10")).toEqual(["2025-11-30", "2025-12-31"]);
  });
});

describe("rendimiento por mes (TWR de cada mes)", () => {
  it("un aporte no cuenta como ganancia", () => {
    // 100 → 110 en febrero (+10 %). En marzo entran 50 (queda en 160) y cierra en 168: 168 / 160 − 1 = +5 %.
    const meses = numeros([p("2026-01-31", 100, 100), p("2026-02-28", 110), p("2026-03-10", 160, 50), p("2026-03-31", 168)]);
    expect(meses).toEqual([
      { mes: "2026-02", desde: "2026-01-31", hasta: "2026-02-28", rendimiento: expect.closeTo(0.1, 12) },
      { mes: "2026-03", desde: "2026-02-28", hasta: "2026-03-31", rendimiento: expect.closeTo(0.05, 12) },
    ]);
  });

  it("el primer mes y el último pueden ser parciales; un mes negativo da negativo", () => {
    // Empieza el 15/1 con 100, cierra enero en 105 (+5 %), febrero en 94,5 (−10 %) y el 10/3 (hoy) en 99,225 (+5 %).
    const puntos = [p("2026-01-15", 100, 100), p("2026-01-31", 105), p("2026-02-28", 94.5), p("2026-03-10", 99.225)];
    const meses = numeros(puntos);
    expect(meses.map((m) => m.mes)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(meses[0]).toMatchObject({ desde: "2026-01-15", hasta: "2026-01-31" });
    expect(meses[2]).toMatchObject({ desde: "2026-02-28", hasta: "2026-03-10" });
    expect(meses[0]!.rendimiento).toBeCloseTo(0.05, 12);
    expect(meses[1]!.rendimiento).toBeCloseTo(-0.1, 12);
    expect(meses[2]!.rendimiento).toBeCloseTo(0.05, 12);
  });

  it("encadenados, los meses dan el mismo TWR que todo el período", () => {
    const puntos = [p("2026-01-15", 100, 100), p("2026-01-20", 130, 30), p("2026-01-31", 126), p("2026-02-14", 100, -30), p("2026-02-28", 104), p("2026-03-31", 101)];
    const producto = rendimientosMensuales(puntos).reduce((acc, m) => acc * (1 + m.rendimiento!.toNumber()), 1) - 1;
    expect(producto).toBeCloseTo(twr(puntos)!.toNumber(), 12);
  });

  it("un mes sin plata invertida no tiene rendimiento (no es 0 %)", () => {
    // Se retira todo a fin de enero, febrero queda en cero y en marzo vuelve a entrar plata (+10 %).
    const meses = numeros([p("2026-01-15", 100, 100), p("2026-01-31", 0, -100), p("2026-02-28", 0), p("2026-03-10", 200, 200), p("2026-03-31", 220)]);
    expect(meses.map((m) => [m.mes, m.rendimiento === null ? null : Number(m.rendimiento.toFixed(6))])).toEqual([
      ["2026-01", null],
      ["2026-02", null],
      ["2026-03", 0.1],
    ]);
  });

  it("con menos de dos puntos no hay meses", () => {
    expect(rendimientosMensuales([])).toEqual([]);
    expect(rendimientosMensuales([p("2026-01-15", 100, 100)])).toEqual([]);
  });
});
