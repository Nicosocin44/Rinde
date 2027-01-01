import { describe, expect, it } from "vitest";
import { cierreDeRueda, momentoDeMercado } from "@/lib/data/freshness";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";

/**
 * DolarAPI le renueva la hora al MEP todos los días, haya rueda o no: el 1/1/2027 el sitio decía "Cierre del 1 ene" con el
 * precio del 30/12. El 31/12 no hay rueda.
 */
describe("De qué día es el cierre que se muestra", () => {
  const momento = (asOf: string, ahora: string) => momentoDeMercado(asOf, new Date(ahora), NO_HABILES_RESPALDO.sinRueda);
  const cierre30 = { asOf: "2026-12-30T20:00:00.000Z", status: "close" };

  it("un feriado, el cierre de la última rueda", () => {
    expect(momento("2027-01-01T18:02:00.000Z", "2027-01-01T15:10:00-03:00")).toEqual(cierre30);
  });
  it("el lunes antes de que abra, también (aunque el precio tenga hora de recién)", () => {
    expect(momento("2027-01-04T11:59:00.000Z", "2027-01-04T09:00:00-03:00")).toEqual(cierre30);
  });
  it("después de un fin de semana largo no queda como desactualizado", () => {
    expect(momento("2026-12-30T19:58:00.000Z", "2027-01-04T10:55:00-03:00")).toEqual(cierre30);
  });
  it("con la rueda abierta, en vivo o demorado según la hora del dato", () => {
    expect(momento("2027-01-04T15:00:00.000Z", "2027-01-04T12:05:00-03:00")).toEqual({ asOf: "2027-01-04T15:00:00.000Z", status: "live" });
    expect(momento("2027-01-04T14:30:00.000Z", "2027-01-04T12:05:00-03:00").status).toBe("delayed");
  });
  it("cerrado el mercado de un día hábil, el cierre es el de hoy", () => {
    const r = momento("2027-01-04T20:00:00.000Z", "2027-01-04T21:00:00-03:00");
    expect(r).toEqual({ asOf: "2027-01-04T20:00:00.000Z", status: "close" });
  });
  it("un precio de antes de la última rueda no se hace pasar por el de esa rueda", () => {
    expect(momento("2026-12-22T20:00:00.000Z", "2027-01-04T09:00:00-03:00")).toEqual({ asOf: "2026-12-22T20:00:00.000Z", status: "stale" });
  });
  it("la rueda cierra a las 17 de Argentina", () => {
    expect(cierreDeRueda("2026-12-30")).toBe("2026-12-30T20:00:00.000Z");
  });
});
