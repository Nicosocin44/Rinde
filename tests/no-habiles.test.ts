import { describe, expect, it } from "vitest";
import { pais } from "@/config/countries/ar";
import { fechaLiquidacion, habilesEntre } from "@/lib/calculos/fechas";
import { diasEspeciales, diasNoHabiles, NO_HABILES_RESPALDO, type Feriado } from "@/lib/calendario/no-habiles";
import { mercadoAbierto } from "@/lib/data/freshness";
import { ruedaAnterior } from "@/lib/data/servicios/mercados";
import { diasSinRueda, fechaDeLaRueda, ruedaAbierta } from "../scripts/rueda.mjs";

/**
 * Los días sin rueda no son los días sin liquidación, y ninguno de los dos es la lista de feriados. Contrastado el
 * 27/12/2026 con el calendario bursátil de BYMA y con el volumen de GGAL, YPFD y PAMP (data912).
 */

/** Los feriados de 2026 que caen en día hábil, como los da ArgentinaDatos. */
const FERIADOS: Feriado[] = [
  ...["2026-01-01", "2026-02-16", "2026-02-17", "2026-03-24", "2026-04-02", "2026-04-03", "2026-05-01", "2026-05-25", "2026-07-09", "2026-11-09", "2026-12-08", "2026-12-25"].map((fecha) => ({ fecha, tipo: "inamovible" })),
  ...["2026-06-15", "2026-08-17", "2026-10-12", "2026-11-23"].map((fecha) => ({ fecha, tipo: "trasladable" })),
  ...["2026-03-23", "2026-07-10", "2026-12-07"].map((fecha) => ({ fecha, tipo: "puente", nombre: "Puente turístico no laborable" })),
];
const { sinRueda, sinLiquidacion } = diasNoHabiles(FERIADOS);
/** Un instante en hora de Argentina (UTC−3). */
const ar = (fechaHora: string) => new Date(`${fechaHora}:00-03:00`);

describe("días sin rueda y días sin liquidación", () => {
  it("en los puentes, el Día del Bancario y el 24/12 hay rueda, pero no se liquida", () => {
    for (const fecha of ["2026-03-23", "2026-07-10", "2026-11-06", "2026-12-07", "2026-12-24"]) {
      expect(sinRueda.has(fecha), fecha).toBe(false);
      expect(sinLiquidacion.has(fecha), fecha).toBe(true);
    }
  });

  it("los feriados, el 10/11 y el 31/12 no hay ni rueda ni liquidación", () => {
    for (const fecha of ["2026-11-09", "2026-11-10", "2026-11-23", "2026-12-08", "2026-12-25", "2026-12-31"]) {
      expect(sinRueda.has(fecha), fecha).toBe(true);
      expect(sinLiquidacion.has(fecha), fecha).toBe(true);
    }
  });

  it("todo día sin rueda es también un día sin liquidación", () => {
    for (const fecha of sinRueda) expect(sinLiquidacion.has(fecha), fecha).toBe(true);
  });

  it("un puente nuevo tiene rueda aunque no esté en la tabla, y aunque la lista fija lo repita sin el tipo", () => {
    const r = diasNoHabiles([{ fecha: "2027-05-24", tipo: "puente" }, { fecha: "2027-05-24" }]);
    expect(r.sinRueda.has("2027-05-24")).toBe(false);
    expect(r.sinLiquidacion.has("2027-05-24")).toBe(true);
  });

  it("sin la API de feriados, la lista fija da lo mismo para los días hábiles de 2026", () => {
    const habiles = (dias: ReadonlySet<string>) => [...dias].filter((f) => f.startsWith("2026") && ![0, 6].includes(new Date(`${f}T12:00:00Z`).getUTCDay())).sort();
    expect(pais.feriadosRespaldo.length).toBeGreaterThan(0);
    expect(habiles(NO_HABILES_RESPALDO.sinRueda)).toEqual(habiles(sinRueda));
    expect(habiles(NO_HABILES_RESPALDO.sinLiquidacion)).toEqual(habiles(sinLiquidacion));
  });
});

describe("lo que cambia en el sitio", () => {
  it("el lunes 7/12, puente, el mercado abre; el 31/12, no", () => {
    expect(mercadoAbierto(ar("2026-12-07T12:00"))).toBe(true);
    expect(mercadoAbierto(ar("2026-12-24T12:00"))).toBe(true);
    expect(mercadoAbierto(ar("2026-12-31T12:00"))).toBe(false);
    expect(mercadoAbierto(ar("2026-12-08T12:00"))).toBe(false);
  });

  it("los precios del martes 8/12, feriado, son los del lunes 7; los del 31/12, los del 30", () => {
    expect(ruedaAnterior(true, ar("2026-12-07T15:00"), sinRueda)).toBeNull();
    expect(ruedaAnterior(false, ar("2026-12-08T15:00"), sinRueda)).toBe("2026-12-07");
    expect(ruedaAnterior(false, ar("2026-12-31T15:00"), sinRueda)).toBe("2026-12-30");
  });

  it("una compra a 24 hs nunca se liquida en un puente, el 24/12 ni el 31/12", () => {
    expect(fechaLiquidacion("2026-12-04", "24hs", sinLiquidacion)).toBe("2026-12-09");
    expect(fechaLiquidacion("2026-12-23", "24hs", sinLiquidacion)).toBe("2026-12-28");
    expect(fechaLiquidacion("2026-12-30", "24hs", new Set([...sinLiquidacion, "2027-01-01"]))).toBe("2027-01-04");
  });

  it("la caución del 23/12 no se atrasa el 24: ese día no se liquida y BYMA no informa cauciones", () => {
    expect(habilesEntre("2026-12-23", "2026-12-27", sinLiquidacion)).toBe(0);
  });
});

describe("el historial (scripts/rueda.mjs) usa la misma lista que la web", () => {
  const delScript = diasSinRueda(FERIADOS);

  it("los mismos días sin rueda", () => {
    expect([...delScript].sort()).toEqual([...sinRueda].sort());
  });

  it("la foto del puente se guarda con su fecha, y la del 31/12 es de la rueda del 30", () => {
    expect(fechaDeLaRueda(ar("2026-12-07T18:30"), delScript)).toBe("2026-12-07");
    expect(fechaDeLaRueda(ar("2026-12-08T19:00"), delScript)).toBe("2026-12-07");
    expect(fechaDeLaRueda(ar("2026-12-31T18:30"), delScript)).toBe("2026-12-30");
    expect(ruedaAbierta(ar("2026-12-07T14:00"), delScript)).toBe(true);
    expect(ruedaAbierta(ar("2026-12-31T14:00"), delScript)).toBe(false);
  });
});

describe("en el calendario", () => {
  const dias = new Map(diasEspeciales(FERIADOS).map((d) => [d.fecha, d]));

  it("cada día dice lo suyo, una sola vez y en orden", () => {
    expect(dias.get("2026-12-07")).toEqual({ fecha: "2026-12-07", nombre: "Puente turístico no laborable", etiqueta: "No se liquida" });
    expect(dias.get("2026-12-08")?.etiqueta).toBe("Feriado");
    expect(dias.get("2026-12-24")).toMatchObject({ nombre: "Nochebuena", etiqueta: "No se liquida" });
    expect(dias.get("2026-12-31")).toMatchObject({ nombre: "Fin de año", etiqueta: "Sin rueda" });
    const fechas = diasEspeciales(FERIADOS).map((d) => d.fecha);
    expect(fechas).toEqual([...new Set(fechas)].sort());
  });
});
