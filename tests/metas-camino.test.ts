import { describe, expect, it } from "vitest";
import { barrasDelCamino, etiquetasDelEje, posicionDeMes, ubicarCarteles } from "@/components/modules/metas/camino";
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

  it("con muchos meses, el mes que se destaca siempre tiene su barra", () => {
    for (const clave of [1, 7, 60, 84, 120, 121])
      for (const maximo of [14, 24]) {
        const b = barrasDelCamino(camino(121), maximo, clave).map((p) => p.mes);
        expect(b).toContain(clave);
        expect(b[0]).toBe(0);
        expect(b[b.length - 1]).toBe(121);
        expect(b.length).toBeLessThanOrEqual(maximo + 1);
      }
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

describe("Metas · tu fecha y el eje", () => {
  it("la fecha cae entre las barras que la rodean", () => {
    const meses = [0, 1, 2, 3];
    const centros = [10, 30, 50, 70];
    expect(posicionDeMes(meses, centros, 2)).toBe(50);
    // 9,9 meses entre la barra 9 y la 10 (aquí, 2,9 entre la 2 y la 3): 50 + 0,9 × 20 = 68.
    expect(posicionDeMes(meses, centros, 2.9)).toBeCloseTo(68);
    expect(posicionDeMes(meses, centros, 3.5)).toBeNull();
  });

  it("con una barra cada tantos meses, interpola entre las que hay", () => {
    expect(posicionDeMes([0, 10, 20], [0, 100, 200], 15)).toBe(150);
  });

  it("los carteles se centran en su mes, no se salen y no se enciman", () => {
    // Solos: centrado, contra la izquierda y contra la derecha.
    expect(ubicarCarteles([{ x: 150, ancho: 60 }], 320)).toEqual([120]);
    expect(ubicarCarteles([{ x: 5, ancho: 60 }], 320)).toEqual([0]);
    expect(ubicarCarteles([{ x: 318, ancho: 60 }], 320)).toEqual([260]);
    // Cerca uno del otro: el segundo se corre a la derecha (100 + 60 + 6 de aire).
    expect(ubicarCarteles([{ x: 130, ancho: 60 }, { x: 150, ancho: 60 }], 320)).toEqual([100, 166]);
    // Sin lugar a la derecha, el primero se corre a la izquierda. El orden de entrada no importa.
    expect(ubicarCarteles([{ x: 315, ancho: 60 }, { x: 300, ancho: 60 }], 320)).toEqual([260, 194]);
  });
});
