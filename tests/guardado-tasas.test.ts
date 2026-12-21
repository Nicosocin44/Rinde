import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import caucionDiciembre from "@data/historico/caucion/2026-12.json";
import { HISTORIAL_TASAS } from "@data/historico/tasas";
import type { FotoTasas } from "@data/historico/tasas/tipos";
import { bymaCaucionesSchema } from "@/lib/data/schemas";
import { normalizarCaucionesByma, normalizarFondos } from "@/lib/data/servicios/pesos";
import { diaDeCaucion, filasDePesos, guardarEnHistorial } from "../scripts/guardar-caucion.mjs";
import { combinarFoto, tasasDeFondos } from "../scripts/guardar-tasas.mjs";
import { pedirJson } from "../scripts/pedir.mjs";
import filasReales from "./fixtures/byma-cauciones.json";
import fondosReales from "./fixtures/comparatasas.json";

/**
 * Qué guardan los trabajos programados (scripts/guardar-*.mjs). GitHub los corre varias veces por día y a cualquier
 * hora: cada corrida tiene que completar lo que falta sin arruinar lo que ya estaba.
 */

const ar = (fechaHora: string) => new Date(`${fechaHora}:00-03:00`);
const pf = (tna: number) => ({ "BANCO A": { tna, tnaNoClientes: null } });
const cu = (tna: number) => ({ FIWIND: { tna, tope: 750_000, fecha: null } });
const fo = (vcp: number) => ({ "Mercado Fondo": { tna: 0.2, vcp, fecha: "2026-12-14" } });
const le = (precio: number) => ({ S29E7: { precio, tea: 0.28, vencimiento: "2027-01-29", dias: 46 } });

const rueda = "2026-12-14";
const completa: FotoTasas = { plazoFijo: pf(0.24), cuentas: cu(0.25), fondos: fo(100), letras: le(108) };
const otra: FotoTasas = { plazoFijo: pf(0.23), cuentas: cu(0.22), fondos: fo(101), letras: le(109) };

describe("cada corrida completa o mejora la foto del día", () => {
  const tarde = { ahora: ar("2026-12-14T18:30"), rueda, abierta: false };
  const madrugada = { ahora: ar("2026-12-15T06:40"), rueda, abierta: false };
  const mediaRueda = { ahora: ar("2026-12-14T12:10"), rueda, abierta: true };

  it("sin foto, guarda todo, aunque sea a la mañana siguiente (así se perdió el 14/12)", () => {
    expect(combinarFoto(undefined, completa, madrugada)).toEqual(completa);
  });

  it("el mismo día, la última reemplaza a la anterior", () => {
    expect(combinarFoto(completa, otra, tarde)).toEqual(otra);
  });

  it("a la mañana siguiente no pisa lo guardado: las billeteras ya publican la tasa del día nuevo", () => {
    expect(combinarFoto(completa, otra, madrugada)).toEqual(completa);
  });

  it("si una fuente falla, no borra lo que ya estaba", () => {
    expect(combinarFoto(completa, { plazoFijo: {}, cuentas: cu(0.22) }, tarde)).toEqual({ ...completa, cuentas: cu(0.22) });
  });

  it("completa solo la parte que faltaba", () => {
    const sinFondos: FotoTasas = { plazoFijo: pf(0.24), cuentas: cu(0.25), letras: le(108) };
    expect(combinarFoto(sinFondos, otra, madrugada)).toEqual({ ...sinFondos, fondos: otra.fondos });
  });

  it("las letras de media rueda esperan el precio de cierre, aunque llegue de madrugada; lo demás queda", () => {
    const provisoria = combinarFoto(undefined, completa, mediaRueda);
    expect(provisoria.letrasSinCierre).toBe(true);
    expect(combinarFoto(provisoria, otra, madrugada)).toEqual({ ...completa, letras: otra.letras });
    // Si justo fallan las letras, sigue esperando.
    expect(combinarFoto(provisoria, { cuentas: cu(0.22) }, madrugada)).toEqual(provisoria);
  });
});

describe("los fondos money market", () => {
  it("el mismo fondo, la misma clase y la misma tasa que muestra la web", () => {
    const { fondos } = normalizarFondos(fondosReales, "2026-12-17");
    const guardados = tasasDeFondos(fondosReales);
    expect(Object.keys(guardados).sort()).toEqual(fondos.map((f) => f.fondo).sort());
    for (const f of fondos) {
      expect(guardados[f.fondo]!.tna, f.fondo).toBeCloseTo(f.tna, 5);
      expect(guardados[f.fondo], f.fondo).toMatchObject({ vcp: f.vcp, fecha: f.fechaVcp });
    }
  });

  it("están los de Mercado Pago y Ualá, y ninguno en dólares", () => {
    const guardados = tasasDeFondos(fondosReales);
    expect(guardados["Mercado Fondo"]).toEqual({ tna: 0.1971, vcp: 26876.626, fecha: "2026-12-16" });
    expect(guardados["Ualintec Ahorro Pesos"]).toBeDefined();
    expect(Object.keys(guardados).filter((f) => /d[oó]lar/i.test(f))).toEqual([]);
  });
});

describe("el historial de la caución", () => {
  const pesos = filasDePesos(filasReales);
  const feriados = new Set(["2026-11-23", "2026-12-07", "2026-12-08"]);

  it("cada plazo con la misma tasa y la misma rueda que muestra la web", () => {
    const web = normalizarCaucionesByma(bymaCaucionesSchema.parse(filasReales), feriados);
    const { fecha, dia } = diaDeCaucion(pesos)!;
    expect(fecha).toBe(web.ultimaRueda);
    expect(Object.keys(dia.plazos).map(Number)).toEqual(web.cauciones.map((c) => c.plazoDias));
    for (const c of web.cauciones) expect(dia.plazos[c.plazoDias]!.tna).toBeCloseTo(c.tna, 5);
  });

  it("sin operaciones no guarda nada: esas filas traen el cierre de la rueda anterior", () => {
    expect(diaDeCaucion([])).toBeNull();
    expect(diaDeCaucion(pesos.map((f) => ({ ...f, volumeAmount: 0, vwap: 0, trade: 0 })))).toBeNull();
  });

  it("una foto más temprana no pisa a la que llega al cierre, y repetida no cambia nada", async () => {
    const carpeta = await mkdtemp(join(tmpdir(), "caucion-"));
    const aLas = (hora: string, vwap: number) => pesos.map((f) => ({ ...f, tradeHour: `${hora}:00`, vwap }));
    const leer = async () => JSON.parse(await readFile(join(carpeta, "2026-11.json"), "utf8"))["2026-11-27"];
    try {
      expect(await guardarEnHistorial(aLas("12:10", 0.2), carpeta)).toBe(true);
      expect(await guardarEnHistorial(aLas("16:59", 0.25), carpeta)).toBe(true);
      expect(await guardarEnHistorial(aLas("13:00", 0.3), carpeta)).toBe(false);
      expect(await guardarEnHistorial(aLas("16:59", 0.25), carpeta)).toBe(false);
      expect((await leer()).hasta).toBe("16:59");
      expect((await leer()).plazos["3"].tna).toBe(0.25);
    } finally {
      await rm(carpeta, { recursive: true, force: true });
    }
  });
});

describe("lo guardado hasta hoy", () => {
  it("la caución trae días con rueda y tasas posibles", () => {
    const dias = Object.entries(caucionDiciembre);
    expect(dias.length).toBeGreaterThanOrEqual(4);
    for (const [fecha, { plazos }] of dias) {
      expect([0, 6], fecha).not.toContain(new Date(`${fecha}T12:00:00Z`).getUTCDay());
      for (const p of Object.values(plazos)) expect(p.tna > 0.01 && p.tna < 3, fecha).toBe(true);
    }
  });

  it("los fondos, desde la rueda del 16/12, con Mercado Pago", () => {
    expect(HISTORIAL_TASAS["2026-12-16"]?.fondos?.["Mercado Fondo"]?.vcp).toBe(26876.626);
  });
});

describe("si la fuente tarda o falla, prueba otra vez", () => {
  afterEach(() => vi.restoreAllMocks());
  const respuesta = (status: number) => new Response("{}", { status });

  it("hasta tres veces, y devuelve lo que llegó", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const pedido = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("tardó")).mockResolvedValueOnce(respuesta(503)).mockResolvedValueOnce(respuesta(200));
    expect(await pedirJson("https://ejemplo.test/x", { espera: 0 })).toEqual({});
    expect(pedido).toHaveBeenCalledTimes(3);
  });

  it("si el pedido está mal, no insiste", async () => {
    const pedido = vi.spyOn(globalThis, "fetch").mockResolvedValue(respuesta(404));
    await expect(pedirJson("https://ejemplo.test/x", { espera: 0 })).rejects.toThrow("respondió 404");
    expect(pedido).toHaveBeenCalledTimes(1);
  });
});
