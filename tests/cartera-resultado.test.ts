import { describe, expect, it } from "vitest";
import { d, derivarPosiciones, valuarPosiciones, type Activo, type Movimiento } from "@/lib/calculos";
import { analizarCartera } from "@/lib/cartera/valuacion";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { carteraEnElTiempo, costoEnElTiempo, desdeLaCompra, mepDe, porElDolar, resultadoCartera, resultadoDeVentas, sinTramoQuieto, totalMovimiento, type DiaCartera } from "@/lib/cartera/resultado";

const HOY = "2026-12-28";
const AAPL: Activo = { id: "cedear:AAPL", tipo: "cedear", nombre: "Apple", ticker: "AAPL", moneda: "ARS" };
const GD35: Activo = { id: "bono:GD35", tipo: "bono", nombre: "Global 2035", ticker: "GD35", moneda: "USD" };
const RARO: Activo = { id: "cedear:RARO", tipo: "cedear", nombre: "Raro", ticker: "RARO", moneda: "ARS" };
const mov = (m: Partial<Movimiento> & Pick<Movimiento, "id" | "activoId" | "fecha">): Movimiento => ({ tipo: "compra", cantidad: "10", precio: "1000", ...m });

const MEP: [string, number][] = [
  ["2026-01-05", 1000],
  ["2026-06-01", 1250],
  ["2026-12-28", 1600],
];
const MEP_HOY = 1600;

const valuar = (activos: Activo[], movimientos: Movimiento[], precios: [string, number][]) => {
  const mapa = new Map(activos.map((a) => [a.id, a]));
  return valuarPosiciones(derivarPosiciones(movimientos, mapa, HOY), mapa, { precios: new Map(precios), mep: MEP_HOY }, HOY);
};

describe("mepDe", () => {
  it("da el último publicado hasta ese día y nada antes del primero", () => {
    const en = mepDe(MEP);
    expect(en("2026-01-05")).toBe(1000);
    expect(en("2026-05-31")).toBe(1000);
    expect(en("2026-06-01")).toBe(1250);
    expect(en("2026-01-04")).toBeNull();
  });
});

describe("porElDolar", () => {
  it("un bono que bajó en dólares y gana en pesos: por la suba del dólar", () => {
    expect(porElDolar(d(79_356), d(-64.8), "USD", "ARS")).toBe("suba");
  });
  it("los dólares guardados, que en dólares no ganan nada, también", () => {
    expect(porElDolar(d(369_600), d(0), "USD", "ARS")).toBe("suba");
  });
  it("si también gana en dólares, no es solo por el dólar", () => {
    expect(porElDolar(d(67_000), d(20), "USD", "ARS")).toBeNull();
  });
  it("si el dólar baja, se pierde en pesos algo que en dólares subió", () => {
    expect(porElDolar(d(-5_000), d(3), "USD", "ARS")).toBe("baja");
  });
  it("mirado en dólares es al revés: pesos que rindieron menos que el dólar pierden por su suba", () => {
    expect(porElDolar(d(-12), d(9_000), "ARS", "USD")).toBe("suba");
    expect(porElDolar(d(12), d(-9_000), "ARS", "USD")).toBe("baja");
  });
  it("en su propia moneda, sin ganancia o sin precio, no hay nada que explicar", () => {
    expect(porElDolar(d(100), d(-1), "ARS", "ARS")).toBeNull();
    expect(porElDolar(d(0), d(-1), "USD", "ARS")).toBeNull();
    expect(porElDolar(null, d(0), "USD", "ARS")).toBeNull();
  });
});

describe("resultadoCartera", () => {
  // 10 Apple a $ 1.000 + $ 100 de comisión (enero, MEP 1.000) y 200 GD35 a US$ 50 cada 100 (junio, MEP 1.250).
  const activos = [AAPL, GD35];
  const movimientos = [
    mov({ id: "a", activoId: AAPL.id, fecha: "2026-01-10", comision: "100" }),
    mov({ id: "b", activoId: GD35.id, fecha: "2026-06-10", cantidad: "200", precio: "50" }),
  ];
  // Hoy: Apple a $ 2.000 → $ 20.000. GD35 a US$ 60 → US$ 120 → $ 192.000.
  const posiciones = valuar(activos, movimientos, [[AAPL.id, 2000], [GD35.id, 60]]);

  it("en pesos: el bono costó lo que valían esos dólares el día que se compró", () => {
    const r = resultadoCartera(posiciones, movimientos, activos, "ARS", MEP, MEP_HOY);
    const apple = r.porActivo.get(AAPL.id)!;
    expect(apple.costo!.toNumber()).toBe(10_100);
    expect(apple.valor.toNumber()).toBe(20_000);
    expect(apple.ganancia!.toNumber()).toBe(9_900);
    const bono = r.porActivo.get(GD35.id)!;
    expect(bono.costo!.toNumber()).toBe(125_000); // US$ 100 × 1.250
    expect(bono.ganancia!.toNumber()).toBe(67_000);
    expect(bono.variacion!.toNumber()).toBeCloseTo(0.536, 10);
    expect(r.total.costo.toNumber()).toBe(135_100);
    expect(r.total.ganancia.toNumber()).toBe(76_900);
    expect(r.sinCosto).toEqual([]);
  });

  it("en dólares: Apple costó lo que valían esos pesos el día que se compró", () => {
    const r = resultadoCartera(posiciones, movimientos, activos, "USD", MEP, MEP_HOY);
    const apple = r.porActivo.get(AAPL.id)!;
    expect(apple.costo!.toNumber()).toBeCloseTo(10.1, 10);
    expect(apple.valor.toNumber()).toBe(12.5);
    const bono = r.porActivo.get(GD35.id)!;
    expect(bono.costo!.toNumber()).toBe(100);
    expect(bono.ganancia!.toNumber()).toBe(20);
    expect(r.total.costo.plus(r.total.ganancia).toNumber()).toBeCloseTo(132.5, 10);
  });

  it("lo que costó más lo que ganás da siempre lo que vale", () => {
    for (const unidad of ["ARS", "USD"] as const) {
      const r = resultadoCartera(posiciones, movimientos, activos, unidad, MEP, MEP_HOY);
      const valor = [...r.porActivo.values()].reduce((s, x) => s.plus(x.valor), d(0));
      expect(r.total.costo.plus(r.total.ganancia).toNumber()).toBeCloseTo(valor.toNumber(), 8);
    }
  });

  it("sin el dólar del día de la compra no inventa el costo: queda afuera del total y se avisa", () => {
    const viejos = [mov({ id: "a", activoId: AAPL.id, fecha: "2026-01-10" }), mov({ id: "b", activoId: GD35.id, fecha: "2023-03-01", cantidad: "200", precio: "50" })];
    const pos = valuar(activos, viejos, [[AAPL.id, 2000], [GD35.id, 60]]);
    const r = resultadoCartera(pos, viejos, activos, "ARS", MEP, MEP_HOY);
    expect(r.porActivo.get(GD35.id)).toMatchObject({ costo: null, ganancia: null, variacion: null });
    expect(r.sinCosto).toEqual(["Global 2035"]);
    expect(r.total.costo.toNumber()).toBe(10_000);
    expect(r.total.ganancia.toNumber()).toBe(10_000);
    // En su propia moneda no hace falta el dólar de ese día.
    expect(resultadoCartera(pos, viejos, activos, "USD", MEP, MEP_HOY).porActivo.get(GD35.id)!.costo!.toNumber()).toBe(100);
  });

  it("sin precio de hoy no dice que ganaste ni que perdiste", () => {
    const m = [mov({ id: "r", activoId: RARO.id, fecha: "2026-01-10" })];
    const r = resultadoCartera(valuar([RARO], m, []), m, [RARO], "ARS", MEP, MEP_HOY);
    expect(r.porActivo.get(RARO.id)).toMatchObject({ ganancia: null, variacion: null });
    expect(r.total.ganancia.toNumber()).toBe(0);
    expect(r.total.costo.toNumber()).toBe(10_000);
  });
});

describe("costoEnElTiempo: la segunda línea del gráfico", () => {
  const activos = [AAPL, GD35];
  const movimientos = [
    mov({ id: "a", activoId: AAPL.id, fecha: "2026-01-10", comision: "100" }), // $ 10.100
    mov({ id: "b", activoId: GD35.id, fecha: "2026-06-10", cantidad: "200", precio: "50" }), // US$ 100 × 1.250 = $ 125.000
    mov({ id: "c", activoId: AAPL.id, fecha: "2026-09-10", tipo: "venta", cantidad: "5", precio: "3000" }), // se va la mitad del costo de Apple
  ];
  const posiciones = valuar(activos, movimientos, [[AAPL.id, 2000], [GD35.id, 60]]);
  const fechas = ["2026-01-10", "2026-03-01", "2026-06-10", "2026-09-09", "2026-09-10", HOY];

  it("sube con cada compra, baja con lo que costó lo vendido y queda quieta entre medio", () => {
    const r = resultadoCartera(posiciones, movimientos, activos, "ARS", MEP, MEP_HOY);
    expect(costoEnElTiempo(fechas, r, movimientos, activos, "ARS", MEP)).toEqual([
      ["2026-01-10", 10_100],
      ["2026-03-01", 10_100],
      ["2026-06-10", 135_100],
      ["2026-09-09", 135_100],
      ["2026-09-10", 130_050],
      [HOY, 130_050],
    ]);
  });

  it("termina en «Te costó», y la distancia con lo que vale hoy es «Ganás», en las dos monedas", () => {
    for (const unidad of ["ARS", "USD"] as const) {
      const r = resultadoCartera(posiciones, movimientos, activos, unidad, MEP, MEP_HOY);
      const ultimo = costoEnElTiempo(fechas, r, movimientos, activos, unidad, MEP)!.at(-1)![1];
      const valor = [...r.porActivo.values()].reduce((t, x) => t.plus(x.valor), d(0)).toNumber();
      expect(ultimo).toBeCloseTo(r.total.costo.toNumber(), 10);
      expect(valor - ultimo).toBeCloseTo(r.total.ganancia.toNumber(), 8);
    }
  });

  it("el gráfico arranca en cero el día de la primera compra y termina en «Ganás», en las dos monedas", () => {
    // Apple se pagó $ 10.100 y ese día cerró a $ 12.000: lo que se ganó ese mismo día no es el punto de partida.
    const serie = fechas.map((fecha, i) => ({ fecha, ars: [12_000, 14_000, 139_000, 141_000, 131_000, 0][i]!, usd: [10, 11, 110, 112, 104, 0][i]! }));
    for (const unidad of ["ARS", "USD"] as const) {
      const r = resultadoCartera(posiciones, movimientos, activos, unidad, MEP, MEP_HOY);
      const vale = [...r.porActivo.values()].reduce((t, x) => t.plus(x.valor), d(0)).toNumber();
      const dias = carteraEnElTiempo(serie.map((p) => (p.fecha === HOY ? { ...p, ars: vale, usd: vale } : p)), r, movimientos, activos, unidad, MEP);
      expect(dias[0]!.fecha).toBe("2026-01-10");
      expect(dias[0]!.tenias).toBe(dias[0]!.costo);
      // El resto queda como estaba: lo que valía ese día.
      expect(dias[1]!.tenias).toBe(unidad === "ARS" ? 14_000 : 11);
      expect(dias.at(-1)!.tenias - dias.at(-1)!.costo!).toBeCloseTo(r.total.ganancia.toNumber(), 8);
    }
  });

  it("si falta el dólar de una compra, el gráfico muestra cuánto valía, también el primer día", () => {
    const viejos = [mov({ id: "v", activoId: GD35.id, fecha: "2023-03-01", cantidad: "200", precio: "50" })];
    const r = resultadoCartera(valuar([GD35], viejos, [[GD35.id, 60]]), viejos, [GD35], "ARS", MEP, MEP_HOY);
    const serie = [{ fecha: "2023-03-01", ars: 90_000, usd: 100 }, { fecha: HOY, ars: 180_000, usd: 120 }];
    expect(carteraEnElTiempo(serie, r, viejos, [GD35], "ARS", MEP)).toEqual([
      { fecha: "2023-03-01", tenias: 90_000, costo: null },
      { fecha: HOY, tenias: 180_000, costo: null },
    ]);
  });

  it("si falta el dólar de una compra no dibuja una línea a medias", () => {
    const viejos = [movimientos[0]!, mov({ id: "v", activoId: GD35.id, fecha: "2023-03-01", cantidad: "200", precio: "50" })];
    const r = resultadoCartera(valuar(activos, viejos, [[AAPL.id, 2000], [GD35.id, 60]]), viejos, activos, "ARS", MEP, MEP_HOY);
    expect(costoEnElTiempo(fechas, r, viejos, activos, "ARS", MEP)).toBeNull();
  });
});

describe("cada movimiento", () => {
  it("lo pagado suma la comisión en la compra y la resta en la venta; los bonos van cada 100", () => {
    expect(totalMovimiento(mov({ id: "1", activoId: AAPL.id, fecha: HOY, comision: "100" }), AAPL).toNumber()).toBe(10_100);
    expect(totalMovimiento(mov({ id: "2", activoId: AAPL.id, fecha: HOY, tipo: "venta", comision: "100" }), AAPL).toNumber()).toBe(9_900);
    expect(totalMovimiento(mov({ id: "3", activoId: GD35.id, fecha: HOY, cantidad: "200", precio: "50" }), GD35).toNumber()).toBe(100);
    expect(totalMovimiento(mov({ id: "4", activoId: GD35.id, fecha: HOY, tipo: "cupon", cantidad: "20.625", precio: "1" }), GD35).toNumber()).toBe(20.625);
  });

  it("desde la compra: en la moneda elegida, con el dólar de cada día", () => {
    const m = mov({ id: "b", activoId: GD35.id, fecha: "2026-06-10", cantidad: "200", precio: "50" });
    const en = mepDe(MEP);
    expect(desdeLaCompra(m, GD35, d(60), "USD", en, MEP_HOY)!.toNumber()).toBeCloseTo(0.2, 10);
    expect(desdeLaCompra(m, GD35, d(60), "ARS", en, MEP_HOY)!.toNumber()).toBeCloseTo(0.536, 10);
    expect(desdeLaCompra(m, GD35, null, "ARS", en, MEP_HOY)).toBeNull();
    expect(desdeLaCompra({ ...m, fecha: "2023-01-01" }, GD35, d(60), "ARS", en, MEP_HOY)).toBeNull();
    expect(desdeLaCompra({ ...m, tipo: "venta" }, GD35, d(60), "ARS", en, MEP_HOY)).toBeNull();
  });

  it("cada venta, contra el costo promedio de ese día; juntas dan lo realizado de la posición", () => {
    const movimientos = [
      mov({ id: "c1", activoId: AAPL.id, fecha: "2026-01-10" }), // 10 a 1.000
      mov({ id: "c2", activoId: AAPL.id, fecha: "2026-02-10", precio: "2000" }), // 10 a 2.000 → promedio 1.500
      mov({ id: "v1", activoId: AAPL.id, fecha: "2026-03-10", tipo: "venta", cantidad: "5", precio: "3000", comision: "50" }),
      mov({ id: "v2", activoId: AAPL.id, fecha: "2026-04-10", tipo: "venta", cantidad: "5", precio: "1000" }),
    ];
    const r = resultadoDeVentas(movimientos, [AAPL]);
    expect(r.get("v1")!.ganancia.toNumber()).toBe(7_450); // 15.000 − 50 − 7.500
    expect(r.get("v1")!.variacion!.toNumber()).toBeCloseTo(7450 / 7500, 10);
    expect(r.get("v2")!.ganancia.toNumber()).toBe(-2_500);
    const realizado = derivarPosiciones(movimientos, new Map([[AAPL.id, AAPL]])).get(AAPL.id)!.realizado;
    expect([...r.values()].reduce((s, x) => s.plus(x.ganancia), d(0)).toNumber()).toBe(realizado.toNumber());
  });

  it("si se vendió más de lo que figura comprado, no dice cuánto dejó", () => {
    const r = resultadoDeVentas([mov({ id: "c", activoId: AAPL.id, fecha: "2026-01-10", cantidad: "2" }), mov({ id: "v", activoId: AAPL.id, fecha: "2026-02-10", tipo: "venta", cantidad: "5" })], [AAPL]);
    expect(r.has("v")).toBe(false);
  });
});

describe("el rendimiento cuenta desde lo que se pagó", () => {
  // De una foto: 10 Apple que costaron $ 1.000 cada una, con una fecha aproximada en la que el mercado ya las tenía a $ 1.500.
  const precios: PreciosCartera = {
    asOf: "2026-12-28T15:00:00-03:00",
    mep: MEP,
    ipc: [],
    pf30: [],
    actuales: { [AAPL.id]: { precio: 2000, variacion: null } },
    historicos: { [AAPL.id]: [["2026-06-01", 1500], ["2026-12-01", 1800]] },
  } as unknown as PreciosCartera;
  const compra = mov({ id: "a", activoId: AAPL.id, fecha: "2026-06-01" });

  it("rinde lo mismo que dice «Ganás»: de $ 10.000 a $ 20.000 es 100 %, no el 33 % que subió desde ese día", () => {
    const a = analizarCartera([AAPL], [compra], precios, HOY);
    expect(a.rendimiento.ars!.twr!.toNumber()).toBeCloseTo(1, 10);
    expect(a.serie.at(-1)!.twr).toBeCloseTo(1, 10);
    expect(a.serie.length).toBe(a.serie.filter((x) => x.ars > 0).length); // el punto en cero no se dibuja
    const r = resultadoCartera(a.posiciones, [compra], [AAPL], "ARS", MEP, MEP_HOY);
    expect(r.total.variacion!.toNumber()).toBeCloseTo(1, 10);
  });

  it("recién cargada, todavía no hay rendimiento que mostrar", () => {
    const a = analizarCartera([AAPL], [{ ...compra, fecha: HOY }], precios, HOY);
    expect(a.rendimiento.ars!.twr).toBeNull();
  });
});

describe("el gráfico sin el principio vacío", () => {
  const dia = (fecha: string, tenias: number, costo: number | null): DiaCartera => ({ fecha, tenias, costo });
  const quieta = [dia("2026-01-10", 1000, 1000), dia("2026-01-17", 1000, 1000), dia("2026-08-08", 1000, 1000)];
  const movida = [dia("2026-08-10", 990, 1000), dia("2026-08-17", 1000, 1000), dia("2026-08-24", 1040, 1000)];

  it("plata depositada en enero que se invirtió en agosto: arranca en agosto, desde cero", () => {
    expect(sinTramoQuieto([...quieta, ...movida])).toEqual([quieta[2], ...movida]);
  });
  it("si se mueve desde el principio, no saca nada (aunque después vuelva a pasar por cero)", () => {
    const serie = [quieta[0]!, ...movida];
    expect(sinTramoQuieto(serie)).toEqual(serie);
  });
  it("si nunca se movió, queda todo", () => {
    expect(sinTramoQuieto(quieta)).toEqual(quieta);
  });
  it("sin el costo no se sabe si estaba quieta: queda todo", () => {
    const serie = [...quieta, ...movida].map((p) => ({ ...p, costo: null }));
    expect(sinTramoQuieto(serie)).toEqual(serie);
  });
});
