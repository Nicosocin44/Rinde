import { describe, expect, it } from "vitest";
import { RATIOS_CEDEARS } from "@data/ar/ratios-cedears";
import { preguntaDividendo, preguntasCedear, ultimoDividendo } from "@/lib/activos/preguntas";
import { ratioCoincide, ratioOficial, textoRatio } from "@/lib/activos/ratio";
import { rango, type Vela } from "@/lib/calculos";

const plano = (s: string) => s.replace(/\s/g, " ");

describe("ratio oficial de los CEDEARs", () => {
  it("el listado de BYMA del 30/11/2026, en los más conocidos", () => {
    expect(ratioOficial("NVDA")).toEqual({ cedears: 24, acciones: 1 });
    expect(ratioOficial("AAPL")).toEqual({ cedears: 20, acciones: 1 });
    expect(ratioOficial("MELI")).toEqual({ cedears: 120, acciones: 1 });
    expect(ratioOficial("SPY")).toEqual({ cedears: 60, acciones: 1 });
    expect(ratioOficial("ABEV")).toEqual({ cedears: 1, acciones: 3 });
    // En el listado figura dos veces: 15:1 es la del fondo de servicios públicos.
    expect(ratioOficial("XLU")).toEqual({ cedears: 15, acciones: 1 });
    expect(ratioOficial("GGAL")).toBeNull();
  });

  it("todos están bien escritos", () => {
    expect(Object.keys(RATIOS_CEDEARS).length).toBeGreaterThan(400);
    for (const [t, r] of Object.entries(RATIOS_CEDEARS)) expect(r, t).toMatch(/^([1-9]\d{0,2}:1|\d{1,2}:\d{1,2}|1:1000)$/);
  });

  it("solo vale si coincide con los precios de hoy", () => {
    const nvda = { cedears: 24, acciones: 1 };
    // 15/12/2026: 8.810 × 24 ÷ 119,91 = 1.763 por dólar, con el CCL a 1.762.
    expect(ratioCoincide(nvda, { cedearArs: 8810, accionUsd: 119.91, dolar: 1762.4 })).toBe(true);
    // HWM figura 1:1 y los precios dicen otra cosa: 7.945 ÷ 236,4 = 34 por dólar.
    expect(ratioCoincide({ cedears: 1, acciones: 1 }, { cedearArs: 7945, accionUsd: 236.4, dolar: 1762.4 })).toBe(false);
    // Un cambio de ratio de 24 a 48 que todavía no está en el listado.
    expect(ratioCoincide(nvda, { cedearArs: 4405, accionUsd: 119.91, dolar: 1762.4 })).toBe(false);
    // Sin precio en EE.UU. no hay con qué comparar: vale el oficial.
    expect(ratioCoincide(nvda, { cedearArs: 8810, accionUsd: null, dolar: 1762.4 })).toBe(true);
  });

  it("se lee en singular y en plural", () => {
    expect(textoRatio({ cedears: 24, acciones: 1 })).toBe("24 CEDEARs = 1 acción");
    expect(textoRatio({ cedears: 1, acciones: 3 })).toBe("1 CEDEAR = 3 acciones");
  });
});

describe("preguntas de un CEDEAR", () => {
  const nvda = { ticker: "NVDA", precio: 8810, ratio: { cedears: 24, acciones: 1 }, accionUsd: 119.91, ccl: 1762.4, conEspecieD: true };

  it("contesta con los números de la ficha", () => {
    const [cuantos, mueve, compra] = preguntasCedear(nvda).map((p) => plano(p.respuesta));
    // 24 × 8.810 = 211.440.
    expect(cuantos).toBe("24. Cada CEDEAR es una parte de la acción: juntar una entera cuesta hoy $ 211.440,00.");
    expect(mueve).toContain("US$ 119,91");
    expect(mueve).toContain("$ 1.762,40");
    expect(compra).toContain("en pesos con el código NVDA o en dólares con el código NVDAD");
  });

  it("si falta un dato, esa pregunta no va", () => {
    const solo = preguntasCedear({ ...nvda, ratio: null, accionUsd: null, precio: null, conEspecieD: false });
    expect(solo).toHaveLength(1);
    expect(solo[0]!.respuesta).toBe("Con una cuenta en un broker, en pesos con el código NVDA.");
  });

  it("un CEDEAR puede ser una acción entera, o varias", () => {
    expect(preguntasCedear({ ...nvda, ratio: { cedears: 1, acciones: 1 } })[0]!.respuesta).toBe("Uno: cada CEDEAR equivale a una acción.");
    expect(preguntasCedear({ ...nvda, ratio: { cedears: 1, acciones: 3 } })[0]!.respuesta).toContain("equivale a 3 acciones");
  });

  it("el dividendo es el último informado, repartido por el ratio", () => {
    const periodos = ["2026-04-26", "2026-07-26", "2026-10-25"].map((fin) => ({ fin }));
    const trimestral = (xs: (number | null)[]) => ({ periodos, valores: { dividendoPorAccion: xs } }) as unknown as Parameters<typeof ultimoDividendo>[0];
    const ultimo = ultimoDividendo(trimestral([0.01, 0.25, 0.25]));
    expect(ultimo).toEqual({ porAccion: 0.25, trimestre: "2026-10-25" });
    // 0,25 ÷ 24 = 0,0104.
    expect(plano(preguntaDividendo("NVDA", ultimo!, nvda.ratio).respuesta)).toContain("US$ 0,25 por acción: son US$ 0,0104 por CEDEAR");
    // El cierre de ejercicio a veces no lo informa: vale el trimestre anterior, pero no uno más viejo.
    expect(ultimoDividendo(trimestral([0.01, 0.25, null]))?.trimestre).toBe("2026-07-26");
    expect(ultimoDividendo(trimestral([0.01, null, null]))).toBeNull();
    expect(ultimoDividendo(null)).toBeNull();
  });
});

describe("rango de 52 semanas con el precio de hoy", () => {
  const vela = (fecha: string, minimo: number, maximo: number): Vela => ({ fecha, apertura: minimo, maximo, minimo, cierre: maximo, volumen: 1 });
  const serie = [vela("2026-10-06", 15000, 16320), vela("2026-12-14", 9105, 9300)];
  it("un mínimo o un máximo de hoy también cuenta", () => {
    expect(rango(serie, "2025-12-15", 8810)).toEqual({ minimo: 8810, maximo: 16320 });
    expect(rango(serie, "2025-12-15", 17000)).toEqual({ minimo: 9105, maximo: 17000 });
    expect(rango(serie, "2025-12-15", null)).toEqual({ minimo: 9105, maximo: 16320 });
    expect(rango([], "2025-12-15", 8810)).toBeNull();
  });
});
