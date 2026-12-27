import { describe, expect, it } from "vitest";
import { HISTORIAL_OPCIONES } from "@data/historico/opciones";
import { HISTORIAL_TASAS } from "@data/historico/tasas";
import { debeGuardarFoto, fechaDeLaRueda, fechaEnArgentina, ruedaAbierta } from "../scripts/rueda.mjs";

/**
 * Con qué fecha se guardan las fotos del historial de tasas y opciones (scripts/rueda.mjs). GitHub larga el trabajo
 * diario con horas de demora: las horas de abajo son las de corridas reales de noviembre y diciembre de 2026.
 */

/** Los días sin rueda. El lunes 7/12, puente, no está: hubo rueda. */
const feriados = new Set(["2026-11-23", "2026-12-08"]);
/** Un instante en hora de Argentina (UTC−3). */
const ar = (fechaHora: string) => new Date(`${fechaHora}:00-03:00`);

describe("la fecha de la foto es la de la rueda de la que salen los datos", () => {
  it("después del cierre, la de hoy", () => {
    expect(fechaDeLaRueda(ar("2026-12-03T18:24"), feriados)).toBe("2026-12-03");
    expect(fechaDeLaRueda(ar("2026-11-19T23:53"), feriados)).toBe("2026-11-19");
  });

  it("pasada la medianoche o antes de que abra, la del día anterior", () => {
    expect(fechaDeLaRueda(ar("2026-11-25T01:49"), feriados)).toBe("2026-11-24");
    expect(fechaDeLaRueda(ar("2026-12-04T07:57"), feriados)).toBe("2026-12-03");
    expect(fechaDeLaRueda(ar("2026-12-04T10:59"), feriados)).toBe("2026-12-03");
    expect(fechaDeLaRueda(ar("2026-12-04T11:00"), feriados)).toBe("2026-12-04");
  });

  it("la del viernes, si corre el sábado (el cierre del viernes ya no se pierde)", () => {
    expect(fechaDeLaRueda(ar("2026-12-05T00:28"), feriados)).toBe("2026-12-04");
    expect(fechaDeLaRueda(ar("2026-12-06T12:00"), feriados)).toBe("2026-12-04");
  });

  it("los feriados se saltean: el martes 24/11, de madrugada, vale el viernes 20 (el lunes 23 fue feriado)", () => {
    expect(fechaDeLaRueda(ar("2026-11-24T02:47"), feriados)).toBe("2026-11-20");
    expect(fechaDeLaRueda(ar("2026-12-08T19:00"), feriados)).toBe("2026-12-07");
  });

  it("sin la lista de feriados, al menos se saltean los fines de semana", () => {
    expect(fechaDeLaRueda(ar("2026-11-30T09:00"))).toBe("2026-11-27");
  });

  it("la fecha en Argentina no depende del huso de la máquina", () => {
    expect(fechaEnArgentina(new Date("2026-12-05T02:59:00Z"))).toBe("2026-12-04");
    expect(fechaEnArgentina(new Date("2026-12-05T03:00:00Z"))).toBe("2026-12-05");
  });
});

describe("cuándo la rueda está abierta (las opciones todavía no cerraron)", () => {
  it("un día hábil, de 11:00 a 17:30", () => {
    expect(ruedaAbierta(ar("2026-12-02T14:19"), feriados)).toBe(true);
    expect(ruedaAbierta(ar("2026-12-02T10:59"), feriados)).toBe(false);
    expect(ruedaAbierta(ar("2026-12-02T17:29"), feriados)).toBe(true);
    expect(ruedaAbierta(ar("2026-12-02T17:41"), feriados)).toBe(false);
  });

  it("nunca un fin de semana ni un feriado", () => {
    expect(ruedaAbierta(ar("2026-12-05T14:00"), feriados)).toBe(false);
    expect(ruedaAbierta(ar("2026-12-08T14:00"), feriados)).toBe(false);
  });
});

describe("cuándo una foto pisa a otra de la misma rueda", () => {
  it("si no hay foto de esa rueda, se guarda siempre", () => {
    expect(debeGuardarFoto(false, ar("2026-12-05T00:28"), "2026-12-04")).toBe(true);
  });

  it("una tomada el mismo día la reemplaza (después del cierre le gana a la de la rueda en curso)", () => {
    expect(debeGuardarFoto(true, ar("2026-12-03T18:24"), "2026-12-03")).toBe(true);
  });

  it("una tomada después no: la mañana siguiente las billeteras ya publican la tasa del día nuevo", () => {
    expect(debeGuardarFoto(true, ar("2026-12-04T07:57"), "2026-12-03")).toBe(false);
    expect(debeGuardarFoto(true, ar("2026-12-06T12:00"), "2026-12-04")).toBe(false);
  });
});

describe("el historial guardado", () => {
  const habil = (fecha: string) => {
    const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
    return dia !== 0 && dia !== 6 && !feriados.has(fecha);
  };

  it("solo tiene fotos de días con rueda", () => {
    expect(Object.keys(HISTORIAL_TASAS).filter((f) => !habil(f))).toEqual([]);
    expect(Object.keys(HISTORIAL_OPCIONES).filter((f) => !habil(f))).toEqual([]);
  });

  it("las opciones, con el cierre de GGAL de cada fecha (data912)", () => {
    const cierres: Record<string, number> = {
      "2026-11-18": 4770,
      "2026-11-19": 4545,
      "2026-11-24": 4617.5,
      "2026-11-25": 4747.5,
      "2026-11-26": 4890,
      "2026-11-30": 5120,
      "2026-12-03": 4625,
      "2026-12-04": 4795,
    };
    for (const [fecha, cierre] of Object.entries(cierres)) expect(HISTORIAL_OPCIONES[fecha]?.GGAL?.precio, fecha).toBe(cierre);
  });
});
