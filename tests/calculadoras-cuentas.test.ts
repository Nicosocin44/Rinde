import { describe, expect, it } from "vitest";
import { activosDisponibles, COMPUESTO_ARS, cuentaCompuesto, cuentaInflacion, cuentaJubilacion, cuentaPlazoFijo, cuentaQueHubiera, cuentaTasas, enPorcentaje, fechaInicialInflacion, inflacionEsperada, JUBILACION, PLAZO_FIJO } from "@/lib/calculadoras/cuentas";
import type { DatosQH } from "@/lib/data/servicios/que-hubiera";

/** Los valores "de antes" son los que mostraban las calculadoras el 24/12/2026, antes del rediseño, con las mismas entradas. */
describe("Las cuentas de las calculadoras (no cambian con el rediseño)", () => {
  it("interés compuesto: $ 1.000.000 + $ 100.000 por mes, al 24,5 % durante 10 años", () => {
    const r = cuentaCompuesto({ ...COMPUESTO_ARS, tea: 24.5, inflacion: 21.8 });
    expect(Math.round(r.final)).toBe(52_071_262);
    expect(r.aportado).toBe(13_000_000);
    expect(Math.round(r.intereses)).toBe(39_071_262);
    expect(Math.round(r.real)).toBe(7_246_449);
    expect(r.serie).toHaveLength(11);
    expect(r.serie[0]).toEqual({ x: 0, base: 1_000_000, extra: 0 });
    expect(r.serie[10]!.base + r.serie[10]!.extra).toBeCloseTo(r.final, 4);
  });

  it("sin tasa, junta justo lo que puso", () => {
    const r = cuentaCompuesto({ capital: 500, aporte: 100, tea: 0, inflacion: 0, anios: 2 });
    expect([r.final, r.aportado, r.intereses, r.real]).toEqual([2_900, 2_900, 0, 2_900]);
  });

  it("jubilación: US$ 1.500 por mes en 25 años, con US$ 5.000 ahorrados", () => {
    const r = cuentaJubilacion(JUBILACION);
    expect(r.objetivo).toBe(450_000);
    expect(Math.round(r.aporte)).toBe(855);
    // La serie termina en el objetivo.
    const fin = r.serie.at(-1)!;
    expect(fin.base + fin.extra).toBeCloseTo(450_000, 2);
  });

  it("jubilación: si lo ahorrado ya alcanza, no hay que poner más", () => {
    expect(cuentaJubilacion({ ...JUBILACION, actual: 1_000_000 }).aporte).toBe(0);
  });

  it("plazo fijo: $ 1.000.000 a 30 días al 24,25 %", () => {
    const r = cuentaPlazoFijo({ ...PLAZO_FIJO, tna: 24.25, inflacionMensual: 0.0164 });
    expect(Math.round(r.interes)).toBe(19_932); // 1.000.000 × 0,2425 × 30 / 365
    expect(Math.round(r.cobra)).toBe(1_019_932);
    expect(r.tea).toBeCloseTo(0.2714, 4);
    expect(r.real).toBeCloseTo((1 + 0.0199315) / 1.0164 - 1, 5);
  });

  it("plazo fijo con el monto vacío: no divide por cero, y la comparación con la inflación sigue", () => {
    const r = cuentaPlazoFijo({ monto: 0, tna: 24, dias: 30, inflacionMensual: 0.02 });
    expect(r.cobra).toBe(0);
    expect(Number.isFinite(r.real)).toBe(true);
    expect(r.real).toBeCloseTo((1 + (0.24 * 30) / 365) / 1.02 - 1, 6);
  });

  it("conversor: 24 % de TNA cada 30 días", () => {
    const r = cuentaTasas(24, "tna", 30);
    expect(r.tna).toBeCloseTo(0.24, 10);
    expect(r.tea).toBeCloseTo(0.2683, 4);
    expect(r.tem).toBeCloseTo(0.0197, 4);
    // Ida y vuelta: la TEA que sale vuelve a la misma TNA.
    expect(cuentaTasas(r.tea * 100, "tea", 30).tna).toBeCloseTo(0.24, 8);
  });

  it("inflación: actualiza el monto y arma el camino mes a mes", () => {
    const serie = [
      { fecha: "2026-01-31", valor: 0.05 },
      { fecha: "2026-02-28", valor: 0.1 },
      { fecha: "2026-03-31", valor: 0.2 },
    ];
    const r = cuentaInflacion(serie, 1000, 2026, 1)!;
    expect(r.hoy).toBeCloseTo(1320, 6); // 1000 × 1,10 × 1,20
    expect(r.acumulada).toBeCloseTo(0.32, 8);
    expect(r.meses).toBe(2);
    expect(r.camino.map((p) => [p.mes, Math.round(p.valor)])).toEqual([["2026-01", 1000], ["2026-02", 1100], ["2026-03", 1320]]);
    expect(cuentaInflacion(serie, 1000, 2026, 4)).toBeNull();
    // Fines de diciembre es el punto de partida del índice: suma también el 5 % de enero. Antes de eso no hay dato.
    expect(cuentaInflacion(serie, 1000, 2025, 12)!.hoy).toBeCloseTo(1386, 6);
    expect(cuentaInflacion(serie, 1000, 2025, 11)).toBeNull();
    expect(fechaInicialInflacion(serie)).toEqual({ mes: 3, anio: 2023 });
  });

  it("inflación esperada: el promedio de los últimos seis meses del REM, o 2 % si no hay", () => {
    expect(inflacionEsperada([9, 1, 1, 1, 1, 1, 1].map((v) => ({ valor: v / 100 })))).toBeCloseTo(0.01, 10);
    expect(inflacionEsperada(null)).toBe(0.02);
    expect(enPorcentaje(0.24512)).toBe(24.5);
    expect(enPorcentaje(0.2425, 2)).toBe(24.25);
  });

  it("¿qué hubiera pasado?: ordena por lo que tendría hoy y saltea lo que no tiene historia", () => {
    const datos: DatosQH = {
      mep: [["2025-12-24", 1000], ["2026-12-24", 1200]],
      blue: [["2025-12-24", 1000], ["2026-12-24", 1100]],
      plazoFijo: [],
      ipc: [],
      remMensual: null,
      activos: { SPY: [["2025-12-24", 10], ["2026-12-24", 15]], AAPL: [] },
      bitcoin: [],
    };
    const activos = [{ ticker: "SPY", nombre: "ETF S&P 500" }, { ticker: "AAPL", nombre: "Apple" }];
    expect(activosDisponibles(datos, activos)).toEqual([activos[0]]);
    const r = cuentaQueHubiera(datos, 1_000_000, "12", activos[0]!, "2026-12-24");
    expect(r.desde).toBe("2025-12-24");
    expect(r.necesario).toBeNull();
    expect(r.escenarios.map((e) => [e.id, Math.round(e.valor)])).toEqual([["activo", 1_500_000], ["mep", 1_200_000], ["blue", 1_100_000], ["quieto", 1_000_000]]);
  });
});
