import { describe, expect, it } from "vitest";
import type { Tenencia } from "@/lib/calculos";
import { lugaresDeLaPlata, nombreDelLugar, resumenLugares } from "@/lib/metas/lugares";
import { DOLARES_GUARDADOS, SIN_INVERTIR } from "@/lib/metas/instrumentos";

const tenencia = (instrumento: Tenencia["instrumento"], aportado: number, valor: number, valorReal = false): Tenencia => ({
  instrumento,
  aportado,
  valor,
  ganancia: valor - aportado,
  ultimaFecha: "2026-12-01",
  valorReal,
});
const FCI = { id: "fci-x", nombre: "Fondo X", tipo: "fci", tea: 0.26 };
const PF = { id: "pf-y", nombre: "Plazo fijo Y", tipo: "plazo_fijo", tea: 0.32, plazoDias: 30 };

describe("Metas · dónde está tu plata", () => {
  it("en dólares, sin invertir y dólares guardados van juntos en una fila que no rinde", () => {
    const l = lugaresDeLaPlata([tenencia(SIN_INVERTIR, 200, 200), tenencia(DOLARES_GUARDADOS, 200, 200)], "USD");
    expect(l).toEqual([{ id: "sin-rendimiento", nombre: "Dólares guardados", tipo: "dolares", valor: 400, ganancia: 0, tea: 0, rinde: false, estimado: false }]);
    expect(resumenLugares(l)).toEqual({ total: 400, rindiendo: 0, ganancia: 0, rinde: "nada" });
  });

  it("varios lugares: de mayor a menor, con lo que rinde y lo que ganó", () => {
    const l = lugaresDeLaPlata([tenencia(SIN_INVERTIR, 500_000, 500_000), tenencia(FCI, 1_800_000, 1_883_773), tenencia(PF, 600_000, 608_734, true)], "ARS");
    expect(l.map((x) => [x.nombre, x.valor, x.rinde, x.estimado])).toEqual([
      ["Fondo X", 1_883_773, true, true],
      ["Plazo fijo Y", 608_734, true, false],
      ["Sin invertir (efectivo o cuenta)", 500_000, false, false],
    ]);
    // 1.883.773 + 608.734 = 2.492.507 rinden, de 2.992.507; ganancia 83.773 + 8.734 = 92.507.
    expect(resumenLugares(l)).toEqual({ total: 2_992_507, rindiendo: 2_492_507, ganancia: 92_507, rinde: "parte" });
  });

  it("lo que quedó en cero no aparece; sin nada, la lista está vacía", () => {
    expect(lugaresDeLaPlata([tenencia(FCI, 0, 0)], "ARS")).toEqual([]);
    expect(resumenLugares([]).rinde).toBe("nada");
    expect(resumenLugares(lugaresDeLaPlata([tenencia(FCI, 100, 110)], "ARS")).rinde).toBe("todo");
  });

  it("los movimientos usan el mismo nombre que la fila: la plata quieta de una meta en dólares es Dólares guardados", () => {
    expect(nombreDelLugar(SIN_INVERTIR, "USD")).toBe("Dólares guardados");
    expect(nombreDelLugar(DOLARES_GUARDADOS, "USD")).toBe("Dólares guardados");
    expect(nombreDelLugar(SIN_INVERTIR, "ARS")).toBe("Sin invertir (efectivo o cuenta)");
    expect(nombreDelLugar(FCI, "ARS")).toBe("Fondo X");
  });
});
