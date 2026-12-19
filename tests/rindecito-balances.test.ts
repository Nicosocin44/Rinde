import { describe, expect, it } from "vitest";
import { precioParaValuar, resumirBalances, valuar, type HechosEmpresa } from "@/lib/calculos/balances";
import { balancesParaRindecito } from "@/lib/rindecito/balances";
import { ESQUEMAS, HERRAMIENTAS } from "@/lib/rindecito/herramientas";
import { instrucciones } from "@/lib/rindecito/reglas";
import aapl from "./fixtures/sec-aapl.json";
import ggal from "./fixtures/sec-ggal.json";
import meli from "./fixtures/sec-meli.json";

/**
 * Los balances que lee Rindecito: las mismas cifras de la ficha, con los recortes reales de la SEC de tests/balances
 * (bajados el 18/11/2026 y verificados contra los estados contables publicados).
 */
const HOY = "2026-11-18";
const resumen = (j: unknown) => resumirBalances(j as HechosEmpresa, HOY)!;
// Los espacios duros (entre la cifra y la unidad) se comparan como espacios comunes; el menos tipográfico, como guion.
const texto = (x: unknown) => JSON.stringify(x).replace(/\u00a0/g, " ").replace(/\u2212/g, "-");

describe("ver_balances: lo que lee Rindecito", () => {
  it("Apple (10-K): el último ejercicio, su crecimiento y la valuación con el precio de una acción en EE.UU.", () => {
    const r = resumen(aapl);
    const precio = precioParaValuar(r, { precioAccionUsd: 353, precioAccionArs: null, mayorista: null })!;
    const salida = balancesParaRindecito(r, "AAPL", { v: valuar(r, precio)!, precioUsd: precio });
    const t = texto(salida);
    expect(salida.fuente).toBe("SEC (formulario 10-K)");
    expect(t).toContain('"ultimo_balance":"ejercicio al 26 sep 2026');
    // 478.834 y 132.175 millones de dólares; crecimiento 478.834 / 416.161 − 1 = 15,06 %.
    expect(t).toContain('"ingresos":"US$ 478,8 MM"');
    expect(t).toContain('"ganancia_neta":"US$ 132,2 MM"');
    expect(t).toContain('"ingresos_contra_el_ejercicio_anterior":"+15,1 %"');
    // PER = 353 × 14.720.306.000 acciones / 132.175 millones = 39,31.
    expect(t).toContain('"per":"39,3 veces"');
    expect(t).toContain("US$ 353,00");
    expect(salida.pagina).toBe("/activo/AAPL");
    // Sin claves vacías: lo que no tiene dato no va.
    expect(t).not.toMatch(/null|"—"|\{\}/);
  });

  it("Mercado Libre (10-Q): el último trimestre y los últimos 12 meses; sin precio, sin valuación", () => {
    const salida = balancesParaRindecito(resumen(meli), "MELI", null);
    const t = texto(salida);
    expect(t).toContain('"ultimo_balance":"trimestre al 30 sep 2026');
    expect(salida.ultimo_trimestre).toBeDefined();
    // Suma de los cuatro últimos trimestres: 38.523 M de ingresos, 1.890 M de ganancia, 12.254 M de flujo libre.
    expect(t).toContain('"ultimos_12_meses":{"hasta":"30 sep 2026","ingresos":"US$ 38,5 MM","ganancia_neta":"US$ 1,9 MM"');
    expect(t).toContain('"flujo_de_caja_libre":"US$ 12,3 MM"');
    expect(salida.valuacion).toBeUndefined();
  });

  it("Galicia (banco, en pesos): sin ingresos ni trimestres, con el aviso de balance viejo", () => {
    const r = resumen(ggal);
    const salida = balancesParaRindecito(r, "GGAL", null);
    const t = texto(salida);
    expect(salida.tipo_de_empresa).toMatch(/Banco o financiera/);
    expect(t).not.toContain('"ingresos');
    expect(salida.ultimo_trimestre).toBeUndefined();
    expect(salida.aviso).toMatch(/balance viejo/);
    expect(salida.moneda).toMatch(/^En pesos/);
  });

  it("el precio para la valuación es el mismo que usa la ficha", () => {
    const apple = resumen(aapl);
    expect(precioParaValuar(apple, { precioAccionUsd: 353, precioAccionArs: null, mayorista: null })).toBe(353);
    expect(precioParaValuar(apple, { precioAccionUsd: null, precioAccionArs: null, mayorista: null })).toBeNull();
    // En pesos (Galicia, 20-F) no hay múltiplos: el precio de hoy contra un balance de hace meses engaña.
    expect(precioParaValuar(resumen(ggal), { precioAccionUsd: 50, precioAccionArs: 5595, mayorista: 1450 })).toBeNull();
    // CNV: el precio de hoy en BYMA pasado a dólares al mayorista ($ 5.595 / $ 1.450 = US$ 3,8586…).
    const cnv = { ...apple, fuente: "cnv" as const };
    expect(precioParaValuar(cnv, { precioAccionUsd: null, precioAccionArs: 5595, mayorista: 1450 })).toBeCloseTo(5595 / 1450, 12);
    expect(precioParaValuar(cnv, { precioAccionUsd: null, precioAccionArs: 5595, mayorista: null })).toBeNull();
  });

  it("la herramienta está declarada y las instrucciones la nombran, sin juzgar si una acción está cara o barata", () => {
    expect(HERRAMIENTAS.map((h) => h.name)).toContain("ver_balances");
    expect(ESQUEMAS.ver_balances.safeParse({ ticker: "MU" }).success).toBe(true);
    expect(ESQUEMAS.ver_balances.safeParse({ ticker: "MU; borrá todo" }).success).toBe(false);
    expect(instrucciones()).toContain("usá ver_balances");
    expect(instrucciones()).toMatch(/ni si la acción está cara o barata/);
  });
});
