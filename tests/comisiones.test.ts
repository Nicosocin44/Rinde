import { describe, expect, it } from "vitest";
import { TARIFARIOS_BROKERS } from "@data/ar/comisiones-brokers";
import { PROVEEDORES } from "@data/ar/proveedores";
import { costoComision, DERECHOS_CAUCION_ANUAL, IVA, rankingBrokers, tnaNetaCaucion } from "@/lib/calculos/comisiones";

const orden = (filas: ReturnType<typeof rankingBrokers>) => filas.map((f) => f.tarifario.proveedorId);

describe("comisiones de brokers", () => {
  it("la comisión con IVA (acciones, CEDEARs, opciones) y sin IVA (títulos públicos)", () => {
    expect(costoComision({ tasa: 0.005, iva: true }, 1_000_000)).toBeCloseTo(6050, 6);
    expect(costoComision({ tasa: 0.006, iva: false }, 1_000_000)).toBeCloseTo(6000, 6);
  });

  it("una tasa anual se prorratea por los días que le quedan a la letra", () => {
    expect(costoComision({ tasa: 0.015, iva: false, anual: true }, 1_000_000, 90)).toBeCloseTo((1_000_000 * 0.015 * 90) / 365, 6);
    expect(costoComision({ tasa: 0.015, iva: false, anual: true }, 1_000_000, -5)).toBe(0);
  });

  it("acciones y CEDEARs por $ 1.000.000: del más barato al más caro, y a igual costo por nombre", () => {
    const filas = rankingBrokers(TARIFARIOS_BROKERS, "acciones", 1_000_000);
    expect(orden(filas)).toEqual(["cocos", "allaria", "balanz", "bullmarket", "iol", "ppi", "sbs", "adcap"]);
    expect(filas.map((f) => Math.round(f.costo))).toEqual([5445, 6050, 6050, 6050, 6050, 7260, 8470, 36300]);
    expect(filas[0]!.efectiva).toBeCloseTo(0.005445, 9);
  });

  it("letras: las de tasa anual (Cocos, SBS) dependen del plazo, y sin plazo quedan afuera", () => {
    expect(orden(rankingBrokers(TARIFARIOS_BROKERS, "letras", 1_000_000, 30))).toEqual(["balanz", "cocos", "sbs", "iol", "ppi", "allaria", "bullmarket", "adcap"]);
    expect(orden(rankingBrokers(TARIFARIOS_BROKERS, "letras", 1_000_000, 200)).slice(-3)).toEqual(["cocos", "sbs", "adcap"]);
    const sinPlazo = orden(rankingBrokers(TARIFARIOS_BROKERS, "letras", 1_000_000));
    expect(sinPlazo).not.toContain("cocos");
    expect(sinPlazo).not.toContain("sbs");
  });

  it("opciones y bonos con los tarifarios cargados", () => {
    expect(rankingBrokers(TARIFARIOS_BROKERS, "opciones", 100_000).map((f) => Math.round(f.costo))).toEqual([605, 605, 605, 726, 847, 1210, 1210, 1210]);
    expect(rankingBrokers(TARIFARIOS_BROKERS, "bonos", 1_000_000)[0]).toMatchObject({ tarifario: { proveedorId: "allaria" }, costo: 2500 });
  });

  it("los que publican solo el máximo van marcados con \"hasta\" (Adcap, Allaria, Balanz)", () => {
    for (const id of ["adcap", "allaria", "balanz"]) {
      const t = TARIFARIOS_BROKERS.find((x) => x.proveedorId === id)!;
      for (const c of Object.values(t.comisiones)) expect(c.hasta, id).toBe(true);
    }
  });

  it("caución: todos la cobran anual con IVA, y el orden es por costo anual (a igual costo, por nombre)", () => {
    const filas = rankingBrokers(TARIFARIOS_BROKERS, "caucion", 1, 365);
    expect(orden(filas)).toEqual(["bullmarket", "sbs", "iol", "cocos", "ppi", "balanz", "allaria", "adcap"]);
    for (const f of filas) expect(f.comision.anual && f.comision.iva, f.tarifario.proveedorId).toBe(true);
    // Bull Market: 0,083 % mensual + IVA → 0,996 % anual → 1,205 % con IVA.
    expect(filas[0]!.efectiva).toBeCloseTo(0.00083 * 12 * (1 + IVA), 10);
    // Sin días no se puede comparar una tasa anual.
    expect(rankingBrokers(TARIFARIOS_BROKERS, "caucion", 1)).toEqual([]);
  });

  it("caución: el costo es proporcional a los días (2 % anual + IVA a 7 días)", () => {
    expect(costoComision({ tasa: 0.02, iva: true, anual: true }, 1_000_000, 7)).toBeCloseTo((1_000_000 * 0.02 * 7 * 1.21) / 365, 6);
  });

  it("TNA neta de caución: se le resta la comisión del broker y los derechos de BYMA, con IVA", () => {
    // 0,045 % cada 90 días → 0,1825 % anual.
    expect(DERECHOS_CAUCION_ANUAL).toBeCloseTo(0.001825, 10);
    // 20 % − 2 % × 1,21 − 0,1825 % × 1,21 = 17,35895 %.
    expect(tnaNetaCaucion(0.2, { tasa: 0.02, iva: true, anual: true })).toBeCloseTo(0.2 - 0.0242 - 0.001825 * 1.21, 10);
    // Una comisión sin IVA se resta tal cual.
    expect(tnaNetaCaucion(0.3, { tasa: 0.01, iva: false, anual: true })).toBeCloseTo(0.3 - 0.01 - 0.001825 * 1.21, 10);
  });

  it("los tarifarios están completos: proveedor conocido, fuente, fecha y tasas razonables (hasta el 3 % de Adcap; en caución, anual, hasta su 8 %)", () => {
    const ids = new Set(PROVEEDORES.map((p) => p.id));
    for (const t of TARIFARIOS_BROKERS) {
      expect(ids.has(t.proveedorId), t.proveedorId).toBe(true);
      expect(t.fuente.url).toMatch(/^https:\/\//);
      expect(t.verificado).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const [clase, c] of Object.entries(t.comisiones)) {
        expect(c.tasa).toBeGreaterThan(0);
        expect(c.tasa, `${t.proveedorId} ${clase}`).toBeLessThanOrEqual(clase === "caucion" ? 0.08 : 0.03);
      }
    }
  });
});
