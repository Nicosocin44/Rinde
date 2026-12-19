import { describe, expect, it } from "vitest";
import { delta, dinero, dolares, MASCARA, ocultarMontos, pesos, pesosCompacto, porcentaje } from "@/lib/format";

/** Saldos ocultos de la cartera: cada importe pasa a "$ ••••", con el mismo ancho, y los porcentajes quedan. */
const NB = " ";

describe("ocultarMontos", () => {
  it("tapa lo que arman los formateadores del sitio, con la moneda y siempre el mismo ancho", () => {
    expect(ocultarMontos(pesos(1_234_567))).toBe(`$${NB}${MASCARA}`);
    expect(ocultarMontos(pesos(80))).toBe(`$${NB}${MASCARA}`);
    expect(ocultarMontos(pesos(-80_000))).toBe(`$${NB}${MASCARA}`);
    expect(ocultarMontos(dolares(1234.5))).toBe(`US$${NB}${MASCARA}`);
    expect(ocultarMontos(dinero(500, "USD"))).toBe(`US$${NB}${MASCARA}`);
    for (const x of [15_000, 2_500_000, 38_523_000_000, 5.2e12]) expect(ocultarMontos(pesosCompacto(x))).toBe(`$${NB}${MASCARA}`);
  });

  it("en un texto, tapa los importes y deja los porcentajes y las palabras", () => {
    const texto = `Tus ${pesos(2_000_000)} en X rinden ${porcentaje(0.32, 0)} TNA: son ${pesos(6600)} más por mes (${delta(0.04, 1)}). Mensuales.`;
    expect(ocultarMontos(texto)).toBe(`Tus $${NB}${MASCARA} en X rinden ${porcentaje(0.32, 0)} TNA: son $${NB}${MASCARA} más por mes (${delta(0.04, 1)}). Mensuales.`);
    expect(ocultarMontos(`${pesos(1000)} y ${dolares(50)}`)).toBe(`$${NB}${MASCARA} y US$${NB}${MASCARA}`);
    // "M" de una palabra no es la unidad de millones.
    expect(ocultarMontos(`${pesos(5000)} Mensuales`)).toBe(`$${NB}${MASCARA} Mensuales`);
    expect(ocultarMontos("Sin importes: 24,5 %")).toBe("Sin importes: 24,5 %");
  });
});
