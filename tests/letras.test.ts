import { describe, expect, it } from "vitest";
import { LECAPS } from "@data/ar/lecaps";
import { EMISIONES } from "@data/ar/licitaciones";
import { d, dias360, temDeLicitacion, valorFinalOficial } from "@/lib/calculos";

describe("El valor final oficial", () => {
  it("cuenta los días como el Tesoro: meses de 30", () => {
    expect(dias360("2026-08-31", "2027-01-29")).toBe(149);
    expect(dias360("2026-11-30", "2027-02-16")).toBe(76);
    // El 31 del vencimiento cuenta como 30 solo si se emitió un 30 o un 31.
    expect(dias360("2025-12-15", "2027-05-31")).toBe(526);
    expect(dias360("2026-08-31", "2027-05-31")).toBe(270);
  });

  it("cada valor final de la tabla sale de la tasa y la fecha de emisión del comunicado", () => {
    for (const e of EMISIONES) {
      const l = LECAPS.find((x) => x.ticker === e.ticker)!;
      expect(valorFinalOficial(e.tem, e.emision, l.vencimiento).toFixed(3), e.ticker).toBe(l.vf.toFixed(3));
      expect(l.vfEstimado, e.ticker).toBe(false);
    }
    expect(LECAPS.filter((l) => !l.vfEstimado).map((l) => l.ticker).sort()).toEqual(EMISIONES.map((e) => e.ticker).sort());
  });

  it("con ese valor final, la TIREA de cada reapertura da la que publicó el Ministerio, al centésimo", () => {
    const reaperturas = EMISIONES.flatMap((e) => e.licitaciones.slice(1).map((x) => ({ e, x })));
    expect(reaperturas.length).toBeGreaterThanOrEqual(7);
    for (const { e, x } of reaperturas) {
      const l = LECAPS.find((y) => y.ticker === e.ticker)!;
      const tirea = d(1).plus(temDeLicitacion(l.vf, x.precio, x.liquidacion, l.vencimiento)).pow(12).minus(1);
      expect(tirea.mul(100).toFixed(2), `${e.ticker} ${x.fecha}`).toBe((x.tirea * 100).toFixed(2));
    }
  });

  it("la primera licitación es a 100 y su TIREA es la tasa mensual por doce meses", () => {
    for (const e of EMISIONES) {
      const [primera] = e.licitaciones;
      expect(primera.precio, e.ticker).toBe(100);
      expect(primera.liquidacion, e.ticker).toBe(e.emision);
      expect(d(1).plus(e.tem).pow(12).minus(1).mul(100).toFixed(2), e.ticker).toBe((primera.tirea * 100).toFixed(2));
    }
  });
});
