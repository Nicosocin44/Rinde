import { describe, expect, it } from "vitest";
import { barrasDelCamino, etiquetasDelEje } from "@/components/modules/metas/camino";
import type { PuntoCamino } from "@/lib/calculos";

const camino = (meses: number): PuntoCamino[] => Array.from({ length: meses + 1 }, (_, mes) => ({ mes, puesto: mes, ganancia: 0, total: mes, objetivo: meses }));

describe("Metas · barras del camino", () => {
  it("una barra por mes cuando entran", () => {
    expect(barrasDelCamino(camino(10), 14).map((p) => p.mes)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("con muchos meses, una cada tantos, siempre con hoy y el último", () => {
    const b = barrasDelCamino(camino(121), 14).map((p) => p.mes);
    expect(b.length).toBeLessThanOrEqual(14);
    expect(b[0]).toBe(0);
    expect(b[b.length - 1]).toBe(121);
  });
});

describe("Metas · etiquetas del eje", () => {
  it("no se enciman y siempre van las prioritarias", () => {
    const centros = Array.from({ length: 11 }, (_, i) => 15 + i * 30);
    const textos = centros.map((_, i) => (i === 0 ? "Hoy" : "sep 2027"));
    const elegidas = etiquetasDelEje(centros, textos, [0, 9, 10]);
    expect(elegidas).toContain(0);
    expect(elegidas).toContain(9);
    const cajas = elegidas.map((i): [number, number] => [centros[i]! - textos[i]!.length * 3, centros[i]! + textos[i]!.length * 3]);
    for (let k = 1; k < cajas.length; k++) expect(cajas[k]![0]).toBeGreaterThanOrEqual(cajas[k - 1]![1]);
  });
});
