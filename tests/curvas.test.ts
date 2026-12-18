import { describe, expect, it } from "vitest";
import { ubicarEtiquetas } from "@/components/charts/etiquetas";
import { fotoDeReferencia, PLAZOS_BONOS, PLAZOS_LECAPS, plazoDe, resumenPorPlazo } from "@/lib/calculos/curvas";
import { atipicas, curvaAjustada, curvaDeLaFoto } from "@/lib/data/servicios/pesos";
import type { FotoTasas } from "@data/historico/tasas/tipos";

describe("curvas: tramos de plazo", () => {
  it("cada plazo cae en un solo tramo; los límites son del tramo siguiente", () => {
    expect(plazoDe(25, PLAZOS_LECAPS)?.nombre).toBe("Corto");
    expect(plazoDe(89.9, PLAZOS_LECAPS)?.nombre).toBe("Corto");
    expect(plazoDe(90, PLAZOS_LECAPS)?.nombre).toBe("Mediano");
    expect(plazoDe(180, PLAZOS_LECAPS)?.nombre).toBe("Largo");
    expect(plazoDe(900, PLAZOS_LECAPS)?.nombre).toBe("Largo");
    // Bonos del 18/12/2026: 29 y 30 cortos, 38 mediano, 35, 41 y 46 largos.
    expect(plazoDe(1.62, PLAZOS_BONOS)?.nombre).toBe("Corto");
    expect(plazoDe(4.05, PLAZOS_BONOS)?.nombre).toBe("Mediano");
    expect(plazoDe(5.03, PLAZOS_BONOS)?.nombre).toBe("Largo");
  });

  it("promedio por tramo y cambio contra la semana con los mismos instrumentos", () => {
    const hoy = [
      { id: "A", x: 30, y: 0.3 },
      { id: "B", x: 60, y: 0.32 },
      { id: "NUEVA", x: 70, y: 0.4 }, // no estaba hace una semana: entra en el promedio, no en el cambio
      { id: "C", x: 200, y: 0.31 },
    ];
    const antes = new Map([
      ["A", 0.29],
      ["B", 0.3],
      ["C", 0.33],
    ]);
    const [corto, mediano, largo] = resumenPorPlazo(hoy, PLAZOS_LECAPS, antes);
    expect(corto!.cantidad).toBe(3);
    expect(corto!.promedio).toBeCloseTo((0.3 + 0.32 + 0.4) / 3, 10);
    expect(corto!.cambio).toBeCloseTo((0.3 + 0.32) / 2 - (0.29 + 0.3) / 2, 10); // +1,5 puntos
    expect(mediano).toMatchObject({ promedio: null, cantidad: 0, cambio: null });
    expect(largo!.cambio).toBeCloseTo(-0.02, 10);
  });

  it("sin foto anterior no hay cambio", () => {
    const [corto] = resumenPorPlazo([{ id: "A", x: 30, y: 0.3 }], PLAZOS_LECAPS);
    expect(corto!.cambio).toBeNull();
  });
});

describe("curvas: la foto de hace una semana", () => {
  const fechas = ["2026-12-02", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-15", "2026-12-17"];
  it("la última con 7 días o más", () => {
    expect(fotoDeReferencia(fechas, "2026-12-18")).toBe("2026-12-11");
    expect(fotoDeReferencia(fechas, "2026-12-17")).toBe("2026-12-10");
    // Lunes 14/12 sin foto: el viernes anterior (fin de semana y feriados no tienen rueda).
    expect(fotoDeReferencia(fechas, "2026-12-21")).toBe("2026-12-11");
  });
  it("null si el historial es más corto que una semana", () => {
    expect(fotoDeReferencia(["2026-12-15", "2026-12-17"], "2026-12-18")).toBeNull();
  });
});

describe("curvas: letras atípicas", () => {
  // Curva del 18/12/2026 a la tarde: S16F7 cerró a 102,49 (+1 % en el día) y rendía 21,6 % entre letras de 27 % y 28 %.
  const letras = [
    { t: "T15E7", dias: 25, tea: 0.27 },
    { t: "S29E7", dias: 39, tea: 0.276 },
    { t: "S16F7", dias: 57, tea: 0.216 },
    { t: "S26F7", dias: 67, tea: 0.28 },
    { t: "T30A7", dias: 130, tea: 0.297 },
    { t: "T31Y7", dias: 161, tea: 0.294 },
    { t: "T30J7", dias: 191, tea: 0.307 },
    { t: "S16L7", dias: 207, tea: 0.313 },
  ];

  it("detecta la letra que se aleja aunque Nelson-Siegel se doble hacia ella", () => {
    expect(atipicas(letras).map((l) => l.t)).toEqual(["S16F7"]);
    // Sin ella, la curva ya no hace la U: sube de punta a punta.
    const sin = curvaAjustada(letras.filter((l) => l.t !== "S16F7"));
    expect(sin.at(-1)!.tea).toBeGreaterThan(sin[0]!.tea);
    expect(Math.min(...sin.map((p) => p.tea))).toBeGreaterThan(0.26);
  });

  it("una curva prolija no tiene atípicas, ni en las puntas", () => {
    const prolija = letras.filter((l) => l.t !== "S16F7");
    expect(atipicas(prolija)).toEqual([]);
  });

  it("con menos de 6 letras no marca ninguna", () => {
    expect(atipicas(letras.slice(0, 5))).toEqual([]);
  });
});

describe("curvas: la curva de LECAPs de otra foto", () => {
  it("recalcula la TEA con el precio de ese día, el valor final de hoy y los días desde esa liquidación", () => {
    const foto: FotoTasas = {
      plazoFijo: {},
      cuentas: {},
      letras: {
        A: { precio: 100, tea: 0, vencimiento: null, dias: null },
        B: { precio: 95, tea: 0, vencimiento: null, dias: null },
        C: { precio: 90, tea: 0, vencimiento: null, dias: null },
        FUERA: { precio: 90, tea: 0, vencimiento: null, dias: null },
      },
    };
    const hoy = [
      { ticker: "A", vencimiento: "2027-01-14", vf: 103, enCurva: true }, // 30 días desde el 15/12
      { ticker: "B", vencimiento: "2027-03-15", vf: 103, enCurva: true },
      { ticker: "C", vencimiento: "2027-06-13", vf: 103, enCurva: true },
      { ticker: "FUERA", vencimiento: "2027-06-13", vf: 103, enCurva: false }, // hoy fuera de la curva: tampoco entra
      { ticker: "NUEVA", vencimiento: "2027-06-13", vf: 103, enCurva: true }, // no estaba en la foto
    ];
    const { puntos, ajuste } = curvaDeLaFoto(hoy, foto, "2026-12-15");
    expect(puntos.map((p) => p.id)).toEqual(["A", "B", "C"]);
    expect(puntos[0]!.dias).toBe(30);
    // 100 → 103 en 30 días: (1,03)^(365/30) − 1.
    expect(puntos[0]!.tea).toBeCloseTo(Math.pow(1.03, 365 / 30) - 1, 6);
    expect(ajuste.length).toBeGreaterThan(0);
  });
});

describe("curvas: tickers sin encimarse", () => {
  const caja = (u: { x: number; y: number; ancla: string }, texto: string) => {
    const w = texto.length * 6.4;
    const x = u.ancla === "middle" ? u.x - w / 2 : u.ancla === "end" ? u.x - w : u.x;
    return { x, y: u.y - 9, w, h: 11 };
  };
  const choca = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it("dos puntos pegados: el segundo busca otro lugar y no se pisan", () => {
    const puntos = [
      { id: "AL29", px: 100, py: 100, texto: "AL29" },
      { id: "GD29", px: 104, py: 102, texto: "GD29" },
    ];
    const u = ubicarEtiquetas(puntos, { ancho: 400, alto: 300 });
    expect(u.size).toBe(2);
    expect(choca(caja(u.get("AL29")!, "AL29"), caja(u.get("GD29")!, "GD29"))).toBe(false);
  });

  it("sin lugar dentro del gráfico, el punto queda sin nombre (se ve al tocarlo)", () => {
    const u = ubicarEtiquetas([{ id: "S16L7", px: 5, py: 5, texto: "S16L7" }], { ancho: 20, alto: 20 });
    expect(u.has("S16L7")).toBe(false);
  });

  it("respeta las zonas ocupadas (nombres de las curvas, tramos)", () => {
    const u = ubicarEtiquetas([{ id: "X", px: 100, py: 100, texto: "X" }], { ancho: 400, alto: 300, ocupadas: [{ x: 80, y: 80, w: 40, h: 15 }] });
    expect(u.get("X")!.y).toBeGreaterThan(100); // arriba estaba ocupado: va abajo
  });
});
