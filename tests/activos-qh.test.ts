import { describe, expect, it } from "vitest";
import { buscarActivos } from "@/lib/calculadoras/activos";
import { cuentaQueHubiera, motivoSinActivo, type ActivoQH } from "@/lib/calculadoras/cuentas";
import { masLarga } from "@/lib/data/servicios/activos-qh";
import type { DatosQH } from "@/lib/data/servicios/que-hubiera";

/** "¿Qué hubiera pasado si…?" con cualquier activo: buscarlo, elegir de dónde sale su historia y contarlo bien. */
describe("buscar un activo", () => {
  const lista: ActivoQH[] = [
    { ticker: "KOD", nombre: "Kodak" },
    { ticker: "PAMP", nombre: "Pampa Energía" },
    { ticker: "KO", nombre: "Coca-Cola" },
    { ticker: "CCEP", nombre: "Embotelladora Coca" },
    { ticker: "AL30", nombre: "Bonar 2030" },
  ];
  const tickers = (q: string) => buscarActivos(lista, q).map((a) => a.ticker);
  it("primero el ticker exacto, después los que empiezan igual", () => expect(tickers("ko")).toEqual(["KO", "KOD"]));
  it("por nombre: primero el que empieza así", () => expect(tickers("coca")).toEqual(["KO", "CCEP"]));
  it("sin acentos, y con más de una palabra", () => {
    expect(tickers("energia")).toEqual(["PAMP"]);
    expect(tickers("PAMPA energía")).toEqual(["PAMP"]);
    expect(tickers("bonar 30")).toEqual(["AL30"]);
  });
  it("vacío o sin coincidencias no trae nada, y respeta el tope", () => {
    expect(tickers("  ")).toEqual([]);
    expect(tickers("zzz")).toEqual([]);
    expect(buscarActivos(lista, "o", 2)).toHaveLength(2);
  });
});

describe("de qué fuente sale la historia", () => {
  const p = (fecha: string, cierre: number) => ({ fecha, cierre });
  const nuestra = [p("2025-11-12", 100), p("2026-12-30", 200)];
  it("la otra, si llega más atrás y coincide", () => {
    const otra = [p("2024-12-30", 50), p("2025-11-12", 101), p("2026-12-30", 199)];
    expect(masLarga(nuestra, otra)).toBe(otra);
  });
  it("la nuestra, si la otra no coincide (mal ajustada) o no llega más atrás", () => {
    expect(masLarga(nuestra, [p("2024-12-30", 500), p("2025-11-12", 1000), p("2026-12-30", 200)])).toBe(nuestra);
    expect(masLarga(nuestra, [p("2025-11-12", 100), p("2026-12-30", 200)])).toBe(nuestra);
    expect(masLarga(nuestra, [])).toBe(nuestra);
  });
  it("sin la nuestra, la otra", () => {
    const otra = [p("2024-12-30", 50), p("2026-12-30", 199)];
    expect(masLarga([], otra)).toBe(otra);
  });
});

describe("contarlo en la calculadora", () => {
  const datos: DatosQH = { mep: [], blue: [], plazoFijo: [], ipc: [], remMensual: null, activos: { X: [["2025-12-30", 10], ["2026-12-30", 12]] }, bitcoin: [] };
  const detalle = (a: Partial<ActivoQH>) => cuentaQueHubiera(datos, 1000, "12", { ticker: "X", nombre: "Equis", ...a }, "2026-12-30").escenarios.find((e) => e.id === "activo");
  it("dice qué se compró según la clase", () => {
    expect(detalle({ clase: "cedear" })).toMatchObject({ valor: 1200, detalle: "Comprás X en BYMA y lo vendés hoy" });
    expect(detalle({ clase: "bono" })?.detalle).toContain("reinvertís lo que paga");
    expect(detalle({ clase: "cedear", deEeuu: true })?.detalle).toContain("en EE.UU.");
  });
  it("si no aparece, dice desde cuándo hay precios", () => {
    expect(motivoSinActivo([["2026-09-02", 5]], "2025-12-30")).toEqual({ tipo: "arranca", fecha: "2026-09-02" });
    expect(motivoSinActivo([["2025-01-02", 5]], "2025-12-30")).toEqual({ tipo: "sin-precio" });
    expect(motivoSinActivo([], "2025-12-30")).toEqual({ tipo: "sin-precio" });
  });
});
