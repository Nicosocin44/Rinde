import { describe, expect, it } from "vitest";
import { LECAPS } from "@data/ar/lecaps";
import { EMISIONES, emisionPorTicker } from "@data/ar/licitaciones";
import type { FotoTasas } from "@data/historico/tasas/tipos";
import { pais } from "@/config/countries/ar";
import { distanciaALaCurva, filasLicitaciones, montoColocado, preguntasLetra, resumenLicitaciones, resumenRuedas, ruedasDeLetra, ruedasParaMostrar } from "@/lib/activos/letras";
import { cambioDePrecio, d, dias360, temDeLicitacion, valorFinalOficial } from "@/lib/calculos";
import type { Lecap } from "@/lib/data/types";

const feriados = new Set<string>(pais.feriadosRespaldo);
const plano = (t: string | null) => (t ?? "").replace(/\s/g, " ");
const letra = (x: Partial<Lecap> & Pick<Lecap, "ticker" | "vencimiento" | "dias" | "tea">): Lecap => ({
  tipo: x.ticker.startsWith("S") ? "LECAP" : "BONCAP", precio: 108.615, vf: 111.685, vfEstimado: false, directo: 0, tna: 0, tem: 0.0201, variacion: 0, volumen: 1, enCurva: true, ...x,
});
const S29E7 = letra({ ticker: "S29E7", vencimiento: "2027-01-29", dias: 42, tea: 0.2743 });
const T15E7 = letra({ ticker: "T15E7", vencimiento: "2027-01-15", dias: 28, tea: 0.264 });
const S16F7 = letra({ ticker: "S16F7", vencimiento: "2027-02-16", dias: 60, tea: 0.281 });

describe("El valor final oficial", () => {
  it("cuenta los días como el Tesoro: meses de 30", () => {
    expect(dias360("2026-08-31", "2027-01-29")).toBe(149);
    expect(dias360("2026-11-30", "2027-02-16")).toBe(76);
    // El 31 del vencimiento cuenta como 30 solo si se emitió un 30 o un 31.
    expect(dias360("2025-12-15", "2027-05-31")).toBe(526);
    expect(dias360("2026-08-31", "2027-05-31")).toBe(270);
  });

  it("cada valor final de la tabla sale de la tasa y la fecha de emisión del comunicado", () => {
    for (const e of EMISIONES) {
      const l = LECAPS.find((x) => x.ticker === e.ticker)!;
      expect(valorFinalOficial(e.tem, e.emision, l.vencimiento).toFixed(3), e.ticker).toBe(l.vf.toFixed(3));
      expect(l.vfEstimado, e.ticker).toBe(false);
    }
    expect(LECAPS.filter((l) => !l.vfEstimado).map((l) => l.ticker).sort()).toEqual(EMISIONES.map((e) => e.ticker).sort());
  });

  it("con ese valor final, la TIREA de cada reapertura da la que publicó el Ministerio, al centésimo", () => {
    const reaperturas = EMISIONES.flatMap((e) => e.licitaciones.slice(1).map((x) => ({ e, x })));
    expect(reaperturas.length).toBeGreaterThanOrEqual(7);
    for (const { e, x } of reaperturas) {
      const l = LECAPS.find((y) => y.ticker === e.ticker)!;
      const tirea = d(1).plus(temDeLicitacion(l.vf, x.precio, x.liquidacion, l.vencimiento)).pow(12).minus(1);
      expect(tirea.mul(100).toFixed(2), `${e.ticker} ${x.fecha}`).toBe((x.tirea * 100).toFixed(2));
    }
  });

  it("la primera licitación es a 100 y su TIREA es la tasa mensual por doce meses", () => {
    for (const e of EMISIONES) {
      const [primera] = e.licitaciones;
      expect(primera.precio, e.ticker).toBe(100);
      expect(primera.liquidacion, e.ticker).toBe(e.emision);
      expect(d(1).plus(e.tem).pow(12).minus(1).mul(100).toFixed(2), e.ticker).toBe((primera.tirea * 100).toFixed(2));
    }
  });
});

describe("Cómo salió al mercado", () => {
  it("lista cada licitación con su tasa mensual y el monto en palabras argentinas", () => {
    const filas = filasLicitaciones(emisionPorTicker.get("S29E7")!, S29E7);
    expect(filas.map((f) => [f.precio, (f.tem * 100).toFixed(2), plano(montoColocado(f.millones))])).toEqual([
      [100, "2.25", "$ 2,38 billones"],
      [104.192, "2.04", "$ 2,71 billones"],
      [106, "2.08", "$ 2,15 billones"],
    ]);
    expect(plano(montoColocado(384_242))).toBe("$ 384 mil millones");
  });

  it("dice cuántas veces se reofreció solo si están todas las licitaciones", () => {
    expect(plano(resumenLicitaciones(emisionPorTicker.get("S29E7")!, S29E7))).toBe(
      "El Tesoro la emitió el 31 ago 2026 a $ 100 por cada 100 nominales, y desde ese día suma 2,25 % por mes hasta llegar a $ 111,69. Después la volvió a ofrecer dos veces. Comprándola hoy en el mercado te llevás 2,01 % por mes: menos que quienes entraron el primer día.",
    );
    const bono = plano(resumenLicitaciones(emisionPorTicker.get("T15E7")!, { ...T15E7, vf: 161.104 }));
    expect(bono).toContain("El Tesoro lo emitió el 31 ene 2025");
    expect(bono).not.toContain("volvió a ofrecer");
  });
});

describe("Cómo cambió su tasa", () => {
  const foto = (precio: number, tea = 0.004): FotoTasas => ({ plazoFijo: {}, cuentas: {}, letras: { S16F7: { precio, tea, vencimiento: "2027-02-16", dias: 70 } } });
  const historial = { "2026-12-02": foto(100.38), "2026-12-03": foto(100.28), "2026-12-04": foto(100.25), "2026-12-09": foto(100.65), "2026-12-10": foto(100.65), "2026-12-15": foto(101.15), "2026-12-16": foto(101.4) };
  const l = { ...S16F7, vf: 105.668, precio: 101.499 };

  it("recalcula la TEA con el valor final oficial: la fuente publicaba 0,4 % los primeros días", () => {
    const ruedas = ruedasDeLetra(historial, l, "2026-12-17", feriados);
    expect(ruedas.map((r) => r.fecha)).toEqual(["2026-12-02", "2026-12-03", "2026-12-09", "2026-12-10", "2026-12-15", "2026-12-16", "2026-12-17"]);
    for (const r of ruedas) expect(r.tea, r.fecha).toBeGreaterThan(0.27);
  });

  it("deja afuera viernes, vísperas de feriado y fines de semana: se liquidan días después y la tasa da de más", () => {
    // El 4/12 era viernes con lunes y martes feriados: se pagaba el 9, y la misma letra mostraba 3 puntos más.
    expect(ruedasDeLetra(historial, l, "2026-12-17", feriados).some((r) => r.fecha === "2026-12-04")).toBe(false);
    const conViernes = { ...historial, "2026-12-17": foto(101.5), "2026-12-18": foto(101.6) };
    for (const hoy of ["2026-12-18", "2026-12-20"]) expect(ruedasDeLetra(conViernes, l, hoy, feriados).at(-1)!.fecha, hoy).toBe("2026-12-17");
  });

  it("el día de hoy va una sola vez, con el precio de ahora", () => {
    expect(ruedasDeLetra(historial, l, "2026-12-16", feriados).at(-1)).toMatchObject({ fecha: "2026-12-16", precio: 101.499 });
  });

  it("muestra pocas filas y separadas; con menos de cinco cierres, ninguna", () => {
    const ruedas = ruedasDeLetra(historial, l, "2026-12-17", feriados);
    expect(ruedasParaMostrar(ruedas).map((r) => r.fecha)).toEqual(["2026-12-03", "2026-12-10", "2026-12-17"]);
    expect(ruedasParaMostrar(ruedas.slice(0, 4))).toEqual([]);
    expect(resumenRuedas([], ruedas, "2026-12-17")).toBeNull();
  });

  it("cuenta la diferencia en puntos, el pico y lo que ganó quien la tenía", () => {
    const ruedas = [
      { fecha: "2026-11-18", precio: 106.6, tea: 0.2665 },
      { fecha: "2026-12-03", precio: 107.31, tea: 0.292 },
      { fecha: "2026-12-17", precio: 108.615, tea: 0.2743 },
    ];
    expect(plano(resumenRuedas(ruedas, ruedas, "2026-12-17"))).toBe(
      "Hoy rinde 27,4 % por año, 0,7 puntos más que el 18 nov. Llegó a 29,2 % el 3 dic. En ese tiempo el precio pasó de $ 106,60 a $ 108,62: 1,9 % de ganancia para quien ya estaba adentro.",
    );
    expect(plano(resumenRuedas(ruedas, ruedas, "2026-12-18"))).toMatch(/^El 17 dic rendía 27,4 %/);
    const enBaja = [ruedas[0]!, { fecha: "2026-12-17", precio: 105, tea: 0.4 }];
    expect(plano(resumenRuedas(enBaja, enBaja, "2026-12-17"))).toContain("1,5 % de pérdida para quien vendió, no para quien espera al vencimiento");
  });
});

describe("Las preguntas de cada letra", () => {
  const todas = [T15E7, S29E7, S16F7];
  const respuestas = (l: Lecap) => preguntasLetra(l, todas, feriados).map((p) => plano(p.respuesta));

  it("explica el código con su propio vencimiento", () => {
    expect(respuestas(S29E7)[0]).toContain("29 es el día, E es enero y 7 es 2027");
    expect(preguntasLetra(T15E7, todas, feriados)[0]!.pregunta).toBe("¿Qué es el T15E7?");
  });

  it("dice cuánto paga y qué día; si vence un día no hábil, cuándo se acredita", () => {
    expect(respuestas(S29E7)[1]).toBe("$ 111,69 por cada 100 nominales, en un solo pago, el viernes 29 de enero de 2027. Con $ 1.000.000 de hoy comprás 920.683 nominales y ese día cobrás $ 1.028.265, antes de la comisión del broker.");
    expect(respuestas({ ...S29E7, vencimiento: "2027-02-06" })[1]).toContain("Como ese día no es hábil, se acredita el 10 feb 2027");
  });

  it("si se vende antes: una suba de 5 puntos baja el precio, más cuanto más falta", () => {
    expect(cambioDePrecio(0.2743, 42, 0.05).mul(100).toFixed(2)).toBe("-0.44");
    expect(cambioDePrecio(0.2743, 42, 0).toNumber()).toBe(0);
    expect(cambioDePrecio(0.31, 250, 0.05).toNumber()).toBeLessThan(cambioDePrecio(0.31, 42, 0.05).toNumber());
    expect(respuestas(T15E7)[2]).toContain("Le queda poco");
    expect(respuestas(S16F7)[2]).toContain("Es de las largas");
  });

  it("compara con la anterior y la siguiente, y avisa en las puntas", () => {
    expect(respuestas(S29E7)[3]).toBe("El T15E7, que vence el 15 ene 2027, rinde 26,4 % por año: 1,0 punto menos. La S16F7, que vence el 16 feb 2027, rinde 28,1 % por año: 0,7 puntos más.");
    expect(respuestas(T15E7)[3]).toMatch(/^Más corta no hay/);
    expect(respuestas(S16F7)[3]).toMatch(/^Más larga no hay/);
  });

  it("no aconseja comprar ni vender", () => {
    const textos = [...todas.flatMap(respuestas), ...EMISIONES.map((e) => e.nota)].join(" ");
    expect(textos).not.toMatch(/conviene|recomend|comprá |vendé /i);
  });
});

describe("La distancia a la curva", () => {
  const ajuste = [{ dias: 30, tea: 0.26 }, { dias: 60, tea: 0.28 }];
  it("interpola entre los puntos de la curva, en puntos", () => {
    expect(distanciaALaCurva({ dias: 45, tea: 0.275 }, ajuste)).toBe(0.5);
    expect(distanciaALaCurva({ dias: 60, tea: 0.27 }, ajuste)).toBe(-1);
    expect(distanciaALaCurva({ dias: 20, tea: 0.27 }, ajuste)).toBeNull();
    expect(distanciaALaCurva({ dias: 90, tea: 0.27 }, ajuste)).toBeNull();
  });
});
