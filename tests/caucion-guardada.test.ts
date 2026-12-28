import { describe, expect, it } from "vitest";
import { sumarDias } from "@/lib/calculos";
import { caucionesGuardadas, elegirCauciones, normalizarCauciones, normalizarCaucionesByma } from "@/lib/data/servicios/pesos";
import { bymaCaucionesSchema } from "@/lib/data/schemas";
import { debeGuardar, filasDePesos } from "../scripts/guardar-caucion.mjs";
import filasReales from "./fixtures/byma-cauciones.json";

/**
 * Caución los fines de semana y feriados: BYMA Data contesta una lista vacía, así que vale la última rueda de BYMA que
 * guardó el job diario (data/historico/caucion/byma.json). El fixture son filas reales del viernes 27/11/2026.
 */

/** Los días sin liquidación: en el puente del lunes 7/12 hubo rueda, pero no caución. */
const feriados = new Set(["2026-11-23", "2026-12-07", "2026-12-08"]);
const filas = bymaCaucionesSchema.parse(filasReales);
const pesos = filasDePesos(filasReales);
const guardado = { guardado: "2026-11-27T19:17:00.000Z", filas: pesos };
const vacio = { guardado: null, filas: [] };
const enVivoVacio = normalizarCaucionesByma([], feriados);
// ArgentinaDatos, trabado en la rueda del 26/11 (como pasó en diciembre de 2026).
const ad = normalizarCauciones([{ plazo: 18, montoContado: 1_000_000, tasaActual: 22, fechaOperacion: "2026-11-26", fechaActualizacion: "2026-12-06T10:00:00.000Z" }]);

const elegir = (hoy: string, guardada: unknown, enVivo = enVivoVacio) =>
  elegirCauciones(
    [
      { fuente: "byma", datos: enVivo },
      { fuente: "byma", datos: caucionesGuardadas(guardada, feriados) },
      { fuente: "argentinadatos", datos: ad },
    ],
    hoy,
    feriados,
  );

describe("la rueda guardada de BYMA", () => {
  it("se lee igual que la respuesta en vivo", () => {
    expect(caucionesGuardadas(guardado, feriados)).toEqual(normalizarCaucionesByma(filas, feriados));
    expect(caucionesGuardadas(guardado, feriados)?.ultimaRueda).toBe("2026-11-27");
  });

  it("vacía (el archivo inicial) o con otra forma, no cuenta", () => {
    expect(caucionesGuardadas(vacio, feriados)).toBeNull();
    expect(caucionesGuardadas({ filas: [{ symbol: "PESOS-3011-U-CT-ARS" }] }, feriados)).toBeNull();
    expect(caucionesGuardadas(null, feriados)).toBeNull();
  });
});

describe("caución un fin de semana o feriado", () => {
  it("el domingo vale la rueda del viernes que guardamos, vigente, y no la de ArgentinaDatos", () => {
    const r = elegir("2026-11-29", guardado);
    expect(r?.fuente).toBe("byma");
    expect(r?.ultimaRueda).toBe("2026-11-27");
    expect(r?.vigente).toBe(true);
    expect(r?.cauciones.map((c) => c.plazoDias)).toEqual([3, 7, 31, 38]);
  });

  it("sin rueda guardada queda ArgentinaDatos, como antes", () => {
    const r = elegir("2026-11-29", vacio);
    expect(r?.fuente).toBe("argentinadatos");
    expect(r?.ultimaRueda).toBe("2026-11-26");
  });

  it("la frescura se cuenta en días hábiles: con 3 de atraso sigue vigente, con 4 no", () => {
    // Del viernes 27/11 al miércoles 2/12 hay 3 hábiles (lunes, martes y miércoles); al jueves 3/12, 4.
    expect(elegir("2026-12-02", guardado)?.vigente).toBe(true);
    expect(elegir("2026-12-03", guardado)?.vigente).toBe(false);
  });

  it("un feriado no cuenta como día de atraso", () => {
    const datos = caucionesGuardadas(guardado, feriados);
    const conFeriado = new Set([...feriados, "2026-12-01"]);
    expect(elegirCauciones([{ fuente: "byma", datos }], "2026-12-03", conFeriado)?.vigente).toBe(true);
  });

  it("el martes 8/12, feriado, con el lunes 7 sin liquidación, vale la rueda del viernes 4/12", () => {
    const delViernes = { ...guardado, filas: pesos.map((f) => ({ ...f, maturityDate: sumarDias(f.maturityDate.slice(0, 10), 7) })) };
    const r = elegir("2026-12-08", delViernes);
    expect(r?.fuente).toBe("byma");
    expect(r?.ultimaRueda).toBe("2026-12-04");
    expect(r?.vigente).toBe(true);
  });

  it("en un día hábil, a igual rueda gana BYMA en vivo", () => {
    const otraTasa = { ...guardado, filas: pesos.map((f) => ({ ...f, vwap: 0.25 })) };
    const enVivo = normalizarCaucionesByma(filas, feriados);
    const r = elegir("2026-11-27", otraTasa, enVivo);
    expect(r?.cauciones).toEqual(enVivo.cauciones);
  });
});

describe("cauciones sin operaciones, contadas desde un sábado", () => {
  it("el cierre anterior es el del viernes, no el del jueves", () => {
    const sabadoSinOperar = filas.map((f) => ({ ...f, daysToMaturity: f.daysToMaturity - 1, volumeAmount: 0, vwap: 0, trade: 0 }));
    const r = normalizarCaucionesByma(sabadoSinOperar, feriados);
    expect(r.ultimaRueda).toBe("2026-11-27");
    expect(r.cauciones[0]).toMatchObject({ plazoDias: 3, tna: 0.2, monto: null, fecha: "2026-11-27" });
  });
});

describe("qué guarda el job (scripts/guardar-caucion.mjs)", () => {
  const sinOperar = pesos.map((f) => ({ ...f, volumeAmount: 0, vwap: 0, trade: 0 }));
  const delLunes = pesos.map((f) => ({ ...f, maturityDate: sumarDias(f.maturityDate.slice(0, 10), 3) }));

  it("solo las filas en pesos, con los campos que lee la web", () => {
    expect(pesos.map((f) => f.symbol)).toEqual(["PESOS-3011-U-CT-ARS", "PESOS-0412-U-CT-ARS", "PESOS-2812-U-CT-ARS", "PESOS-0401-U-CT-ARS", "PESOS-0102-U-CT-ARS"]);
    expect(pesos.every((f) => !("settlementPrice" in f) && !("denominationCcy" in f))).toBe(true);
    expect(bymaCaucionesSchema.safeParse(pesos).success).toBe(true);
    expect(() => filasDePesos({ error: "x" })).toThrow();
  });

  it("nunca pisa lo guardado con una respuesta vacía, igual o de una rueda más vieja", () => {
    expect(debeGuardar([], pesos)).toBe(false);
    expect(debeGuardar(filasDePesos([]), pesos)).toBe(false);
    expect(debeGuardar(pesos, pesos)).toBe(false);
    expect(debeGuardar(pesos, delLunes)).toBe(false);
  });

  it("guarda la primera vez, una rueda más nueva, o la misma rueda con más operaciones", () => {
    expect(debeGuardar(pesos, [])).toBe(true);
    expect(debeGuardar(pesos, null)).toBe(true);
    expect(debeGuardar(delLunes, pesos)).toBe(true);
    expect(debeGuardar(pesos.map((f) => ({ ...f, vwap: 0.25 })), pesos)).toBe(true);
    expect(debeGuardar(pesos, sinOperar)).toBe(true);
  });

  it("en la misma rueda, el cierre anterior no reemplaza a la rueda que ya operó", () => {
    expect(debeGuardar(sinOperar, pesos)).toBe(false);
  });
});
