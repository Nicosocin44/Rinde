import { describe, expect, it } from "vitest";
import { recortarHistoria, redondearPrecio, sumarDias, unirHistoria, type VelaCompacta } from "@/lib/calculos";

/** Una serie con un precio por día que termina el 15/12/2026. */
const serieDe = (dias: number): [string, number][] => Array.from({ length: dias }, (_, i) => [sumarDias("2026-12-15", i - dias + 1), 100 + i]);
const velasDe = (serie: [string, number][]): VelaCompacta[] => serie.map(([f, v]) => [f, v - 1, v + 2, v - 2, v]);

describe("historia del gráfico: lo que viaja con la ficha y lo que se pide después", () => {
  it("con 25 años de precios manda los últimos 400 días y dice desde cuándo", () => {
    const serie = serieDe(9000);
    const r = recortarHistoria(serie, velasDe(serie));
    // 15/12/2026 menos 400 días = 10/11/2025.
    expect(r.antesDe).toBe("2025-11-10");
    expect(r.serie).toHaveLength(401);
    expect(r.serie[0]![0]).toBe("2025-11-10");
    expect(r.serie.at(-1)).toEqual(serie.at(-1));
    expect(r.velas).toHaveLength(401);
    expect(r.velas![0]![0]).toBe("2025-11-10");
  });

  it("el rango de un año del gráfico (366 días) entra entero", () => {
    const { serie } = recortarHistoria(serieDe(9000));
    expect(serie[0]![0] <= sumarDias("2026-12-15", -366)).toBe(true);
  });

  it("si la historia es corta va entera y no hay nada para pedir", () => {
    const serie = serieDe(300);
    const r = recortarHistoria(serie, velasDe(serie));
    expect(r.antesDe).toBeNull();
    expect(r.serie).toEqual(serie);
    expect(r.velas).toHaveLength(300);
    expect(recortarHistoria([])).toEqual({ serie: [], velas: undefined, antesDe: null });
  });

  it("un activo que casi no opera manda al menos 30 precios, aunque sean de hace años", () => {
    const vieja = serieDe(900).slice(0, 200); // dejó de operar y hoy volvió a tener precio
    const r = recortarHistoria([...vieja, ["2026-12-15", 500]]);
    expect(r.serie).toHaveLength(30);
    expect(r.serie.at(-1)).toEqual(["2026-12-15", 500]);
  });

  it("lo que se pide más lo que ya estaba es la serie completa, sin huecos ni fechas repetidas", () => {
    const serie = serieDe(2000);
    const velas = velasDe(serie);
    const r = recortarHistoria(serie, velas);
    const anterior = velas.filter((v) => v[0] < r.antesDe!);
    expect(unirHistoria(anterior, r.velas!)).toEqual(velas);
    expect(
      unirHistoria(
        anterior.map((v): [string, number] => [v[0], v[4]]),
        r.serie,
      ),
    ).toEqual(serie);
    // Si llegara de más (la página se actualizó mientras tanto), las fechas repetidas se sacan.
    expect(unirHistoria(serie, r.serie)).toEqual(serie);
  });

  it("los precios viajan sin los decimales que deja la división por el dólar", () => {
    expect(redondearPrecio(5.497312109834512)).toBe(5.497312);
    expect(redondearPrecio(83970)).toBe(83970);
    expect(redondearPrecio(0.001234567890123)).toBe(0.0012345679);
  });
});
