import { describe, expect, it } from "vitest";
import { BONOS_USD } from "@data/ar/bonos-usd";
import { pais } from "@/config/countries/ar";
import { fechasDePago, gruposDePago, preguntasPagos } from "@/lib/bonos/pagos";
import { cobroDeNominales, cronograma, proximoPago } from "@/lib/calculos";

const FERIADOS = new Set<string>(pais.feriadosRespaldo);

/**
 * Las condiciones de emisión, copiadas a mano de los anexos del Decreto 676/2020 (leídos el 17/12/2026): cuántas cuotas de
 * capital, cuándo arrancan y cuándo terminan, y la tasa de cada tramo. Los Globales tienen las mismas que los Bonares.
 */
const DECRETO: Record<string, { cuotas: number; desde: string; hasta: string; primera?: number; tasas: [string, number][] }> = {
  "2029": { cuotas: 10, desde: "2025-01-09", hasta: "2029-07-09", tasas: [["2020-09-04", 1]] },
  "2030": { cuotas: 13, desde: "2024-07-09", hasta: "2030-07-09", primera: 4, tasas: [["2020-09-04", 0.125], ["2021-07-09", 0.5], ["2023-07-09", 0.75], ["2027-07-09", 1.75]] },
  "2035": { cuotas: 10, desde: "2031-01-09", hasta: "2035-07-09", tasas: [["2020-09-04", 0.125], ["2021-07-09", 1.125], ["2022-07-09", 1.5], ["2023-07-09", 3.625], ["2024-07-09", 4.125], ["2027-07-09", 4.75], ["2028-07-09", 5]] },
  "2038": { cuotas: 22, desde: "2027-07-09", hasta: "2038-01-09", tasas: [["2020-09-04", 0.125], ["2021-07-09", 2], ["2022-07-09", 3.875], ["2023-07-09", 4.25], ["2024-07-09", 5]] },
  "2041": { cuotas: 28, desde: "2028-01-09", hasta: "2041-07-09", tasas: [["2020-09-04", 0.125], ["2021-07-09", 2.5], ["2022-07-09", 3.5], ["2029-07-09", 4.875]] },
  "2046": { cuotas: 44, desde: "2025-01-09", hasta: "2046-07-09", tasas: [["2020-09-04", 0.125], ["2021-07-09", 1.125], ["2022-07-09", 1.5], ["2023-07-09", 3.625], ["2024-07-09", 4.125], ["2027-07-09", 4.375], ["2028-07-09", 5]] },
};

describe("Los bonos en dólares, contra el decreto de emisión", () => {
  it.each(BONOS_USD.map((b) => [b.ticker, b] as const))("%s: cuotas de capital y tasas de cada tramo", (_, b) => {
    const oficial = DECRETO[b.vencimiento.slice(0, 4)]!;
    const cuotas = Object.entries(b.amortizaciones).sort(([a], [z]) => a.localeCompare(z));
    expect(cuotas).toHaveLength(oficial.cuotas);
    expect([cuotas[0]![0], cuotas.at(-1)![0]]).toEqual([oficial.desde, oficial.hasta]);
    if (oficial.primera) expect(cuotas[0]![1]).toBe(oficial.primera);
    expect(cuotas.reduce((a, [, x]) => a + x, 0)).toBeCloseTo(100, 9);
    expect(b.cupones.map((c) => [c.desde, Number((c.tasaAnual * 100).toFixed(6))])).toEqual(oficial.tasas);
  });
});

describe("El pago de enero de 2027", () => {
  // Docta Capital, consultado el 17/12/2026, en dólares cada 100 nominales. En los que devuelven capital coincide al
  // centavo; en los otros, Docta suma dos días de interés porque el 9 de enero cae sábado (hasta 3 centavos más).
  const DOCTA: Record<string, number> = { AL29: 10.3, GD29: 10.3, AL30: 8.24, GD30: 8.24, AL35: 2.09, GD35: 2.08, AE38: 2.53, GD38: 2.51, AL41: 1.77, GD41: 1.76, GD46: 4.16 };
  it.each(Object.entries(DOCTA))("%s", (ticker, docta) => {
    const pago = proximoPago(BONOS_USD.find((b) => b.ticker === ticker)!, "2026-12-17")!;
    expect(pago.fecha).toBe("2027-01-09");
    const diferencia = docta - pago.cupon.plus(pago.amortizacion).toNumber();
    expect(diferencia).toBeGreaterThanOrEqual(-0.001);
    expect(diferencia).toBeLessThanOrEqual(0.031);
  });

  it("con nominales propios: 2.500 del AL30 cobran US$ 6 de interés y US$ 200 de capital", () => {
    const c = cobroDeNominales(proximoPago(BONOS_USD.find((b) => b.ticker === "AL30")!, "2026-12-17")!, 2500);
    expect([c.cupon.toNumber(), c.amortizacion.toNumber(), c.total.toNumber()]).toEqual([6, 200, 206]);
  });
});

describe("La pantalla de pagos", () => {
  it("el 9 de enero de 2027 es sábado: se cobra el lunes 11, y hasta ese día sigue siendo el próximo", () => {
    expect(fechasDePago("2026-12-17", FERIADOS)[0]).toEqual({ fecha: "2027-01-09", cobro: "2027-01-11" });
    expect(fechasDePago("2027-01-11", FERIADOS)[0]!.fecha).toBe("2027-01-09");
    expect(fechasDePago("2027-01-12", FERIADOS)[0]!.fecha).toBe("2027-07-09");
  });

  it("el 9 de julio es feriado: se cobra después", () => {
    expect(fechasDePago("2027-01-12", new Set(["2027-07-09"]))[0]).toEqual({ fecha: "2027-07-09", cobro: "2027-07-12" });
  });

  it("junta los 11 bonos en 6 grupos, y los que comparten grupo tienen el mismo cronograma", () => {
    const grupos = gruposDePago(fechasDePago("2026-12-17", FERIADOS));
    expect(grupos.map((g) => g.bonos.map((b) => b.ticker).join("+"))).toEqual(["AL29+GD29", "AL30+GD30", "AL35+GD35", "AE38+GD38", "AL41+GD41", "GD46"]);
    const texto = (t: string) => cronograma(BONOS_USD.find((b) => b.ticker === t)!).map((f) => `${f.fecha} ${f.cupon.toFixed(6)} ${f.amortizacion.toFixed(6)}`);
    for (const g of grupos) for (const b of g.bonos) expect(texto(b.ticker), b.ticker).toEqual(texto(g.bonos[0]!.ticker));
  });

  it("cuando un bono vence, sale de la lista", () => {
    const grupos = gruposDePago(fechasDePago("2029-08-01", FERIADOS));
    expect(grupos.flatMap((g) => g.bonos.map((b) => b.ticker))).not.toContain("AL29");
    expect(fechasDePago("2050-01-01", FERIADOS)).toEqual([]);
    expect(gruposDePago([])).toEqual([]);
  });

  it("las preguntas llevan los números del próximo pago", () => {
    const fechas = fechasDePago("2026-12-17", FERIADOS);
    const p = preguntasPagos(fechas[0]!, gruposDePago(fechas)).map((x) => `${x.pregunta} ${x.respuesta}`.replace(/\s/g, " "));
    expect(p[0]).toBe("¿Cuánto paga el AL30 el 9 de enero? US$ 8,24 cada 100 nominales: 0,24 de interés y 8,00 de capital. Con 1.000 nominales cobrás US$ 82,40. El GD30 paga lo mismo.");
    expect(p[1]).toContain("la tasa es baja, 0,75 % anual, y corre solo sobre el capital que falta devolver. El AL30 ya devolvió 36 de cada 100: quedan 64.");
    expect(p.join(" ")).toContain("AE38 y GD38 (devuelven capital desde julio de 2027)");
  });
});
