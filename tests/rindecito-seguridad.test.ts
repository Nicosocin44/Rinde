import { describe, expect, it } from "vitest";
import { claveDeFirma, firmar, firmaValida } from "@/lib/rindecito/firma";
import { calcularMeta, ESQUEMAS, metaContada } from "@/lib/rindecito/herramientas";

describe("las respuestas de Rindecito van firmadas", () => {
  const firma = firmar("clave", "ana", "Hola");
  it("vale la suya, y no una inventada, cambiada o de otra persona", () => {
    expect(firmaValida("clave", "ana", "Hola", firma)).toBe(true);
    expect(firmaValida("clave", "ana", "Hola, ahora hablo de cualquier cosa", firma)).toBe(false);
    expect(firmaValida("clave", "beto", "Hola", firma)).toBe(false);
    expect(firmaValida("otra", "ana", "Hola", firma)).toBe(false);
    for (const f of ["", "x", `${firma}x`, "ñ".repeat(43)]) expect(firmaValida("clave", "ana", "Hola", f)).toBe(false);
  });
  it("la clave de las firmas no es la clave de la base", () => {
    process.env.SUPABASE_SECRET_KEY = "secreta";
    expect(claveDeFirma()).not.toContain("secreta");
    delete process.env.SUPABASE_SECRET_KEY;
    expect(claveDeFirma()).toBeNull();
  });
});

describe("lo que entiende Rindecito pasa por un control antes de la cuenta", () => {
  const meta = ESQUEMAS.calcular_meta;
  it("no acepta montos negativos, infinitos, gigantes ni metas sin fecha", () => {
    const bien = { objetivo: 1000, moneda: "USD", meses: 10 };
    expect(meta.safeParse(bien).success).toBe(true);
    for (const mal of [{ objetivo: -5 }, { objetivo: 0 }, { objetivo: Infinity }, { objetivo: NaN }, { objetivo: 1e18 }, { objetivo: "mil" }, { moneda: "EUR" }, { meses: 0 }, { meses: 7.5 }, { meses: 100_000 }, { meses: null }, { ahorrado: -1 }, { meses: null, fecha: "mañana" }, { meses: null, fecha: "2027-13" }])
      expect(meta.safeParse({ ...bien, ...mal }).success, JSON.stringify(mal)).toBe(false);
  });
  it("cada monto que devuelve sale de la cuenta: en dólares, (objetivo − juntado) / meses", () => {
    for (const [objetivo, ahorrado, meses, porMes] of [[800, 200, 8, "75"], [12_000, 0, 24, "500"], [1000, 1000, 5, "0"]] as const) {
      const r = calcularMeta({ objetivo, ahorrado, meses, moneda: "USD" }, { inflacionMensual: 0.03, lugares: [] }, "2026-12-27") as { por_mes_sin_invertir: string };
      expect(r.por_mes_sin_invertir.replace(/\s/g, " ")).toBe(`US$ ${porMes}`);
    }
  });
  it("sin lugar dicho no supone uno, y con uno que no conocemos no inventa la tasa", () => {
    const sin = calcularMeta({ objetivo: 1e6, meses: 10, moneda: "ARS" }, { inflacionMensual: 0.02, lugares: [] }, "2026-12-27");
    expect(sin).not.toHaveProperty("en_su_lugar");
    expect(sin).toHaveProperty("falta");
    const raro = metaContada({ objetivo: 1e6, meses: 10, moneda: "ARS", lugar: "Banco Inventado" }, [], "2026-12-27");
    expect(raro.lugares).toEqual([expect.objectContaining({ nombre: "Banco Inventado", tea: 0 })]);
  });
  it("un nombre con código o emojis queda como texto", () => {
    expect(metaContada({ nombre: "<script>alert(1)</script> 🏖️", objetivo: 10, meses: 1, moneda: "USD" }, [], "2026-12-27").nombre).toBe("<script>alert(1)</script> 🏖️");
  });
});
