import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cartera/precios/route";
import type { Activo, Movimiento } from "@/lib/calculos/cartera";
import { analizarCartera, anioDeLaPrimera } from "@/lib/cartera/valuacion";
import { vaciarRespaldo } from "@/lib/data/cache";
import { conDolarDeAhora, desdeCuando, type PreciosCartera } from "@/lib/data/servicios/cartera";

/** Una cartera real cuando se cae una fuente: nunca un número inventado, y si algo está al costo, se dice. */
const HOY = "2026-12-27";
const dolares: Activo = { id: "efectivo_usd:ahorro", tipo: "efectivo_usd", nombre: "Dólares", moneda: "USD" };
const apple: Activo = { id: "cedear:AAPL", tipo: "cedear", nombre: "Apple", ticker: "AAPL", moneda: "ARS" };
const movs: Movimiento[] = [
  { id: "1", activoId: dolares.id, fecha: "2026-11-01", tipo: "deposito", cantidad: "1000", precio: "1" },
  { id: "2", activoId: apple.id, fecha: "2026-11-01", tipo: "compra", cantidad: "10", precio: "20000" },
];
const precios = (cambios: Partial<PreciosCartera> = {}): PreciosCartera => ({
  actuales: { "cedear:AAPL": { precio: 22_000, variacion: 0.01 } },
  historicos: {},
  mep: [["2026-10-30", 1600], ["2026-12-25", 1660]],
  mepDiario: [["2026-10-30", 1600], ["2026-12-25", 1660]],
  ipc: [],
  pf30: [],
  mejores: { liquida: null, a30: null, lecaps: [] },
  asOf: `${HOY}T12:00:00Z`,
  ...cambios,
});

describe("valuar la cartera", () => {
  it("con todo bien: 1.000 dólares al MEP más 10 CEDEARs", () => {
    const a = analizarCartera([dolares, apple], movs, precios(), HOY);
    expect(a.totalArs).toBe(1000 * 1660 + 10 * 22_000);
    expect(a.sinPrecio).toEqual([]);
  });
  it("sin el dólar MEP no se valúa a un peso por dólar: es una falla", () => {
    expect(() => analizarCartera([dolares, apple], movs, precios({ mep: [] }), HOY)).toThrow(/MEP/);
  });
  it("sin el precio de un activo, lo valúa al costo y lo dice", () => {
    const a = analizarCartera([dolares, apple], movs, precios({ actuales: {} }), HOY);
    expect(a.totalArs).toBe(1000 * 1660 + 10 * 20_000);
    expect(a.sinPrecio).toEqual(["Apple"]);
  });
  it("sin inflación publicada no compara contra 0 %", () => {
    expect(analizarCartera([apple], movs.slice(1), precios(), HOY).benchmarks.ipc).toBeNull();
  });
});

describe("el dólar de ahora", () => {
  const cierres: [string, number][] = [["2026-12-29", 1640], ["2026-12-30", 1652.7]];
  it("va al final: el total usa el mismo que la barra de arriba, no el cierre de ayer", () => {
    expect(conDolarDeAhora(cierres, { venta: 1667.5, asOf: "2026-12-31T17:00:00-03:00" })).toEqual([...cierres, ["2026-12-31", 1667.5]]);
  });
  it("cuando la fuente suma el cierre del día, el total no cambia solo", () => {
    expect(conDolarDeAhora([...cierres, ["2026-12-31", 1660]], { venta: 1667.5, asOf: "2026-12-31T17:00:00-03:00" }).at(-1)).toEqual(["2026-12-31", 1667.5]);
  });
  it("un sábado, con el precio del viernes, sigue valiendo el que se muestra", () => {
    expect(conDolarDeAhora([...cierres, ["2027-01-02", 1652.7]], { venta: 1667.5, asOf: "2026-12-31T17:00:00-03:00" }).at(-1)).toEqual(["2026-12-31", 1667.5]);
  });
  it("de noche es todavía el mismo día en Argentina", () => {
    expect(conDolarDeAhora(cierres, { venta: 1667.5, asOf: "2027-01-01T01:30:00Z" }).at(-1)![0]).toBe("2026-12-31");
  });
  it("si quedó viejo porque la fuente está caída, valen los cierres", () => {
    expect(conDolarDeAhora(cierres, { venta: 1580, asOf: "2026-12-22T17:00:00-03:00" })).toBe(cierres);
  });
  it("si no contesta, quedan los cierres", () => {
    expect(conDolarDeAhora(cierres, undefined)).toBe(cierres);
  });
});

describe("desde cuándo se piden precios", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-31T15:00:00Z") }));
  afterEach(() => vi.useRealTimers());
  const compra = (fecha: string): Movimiento[] => [...movs, { id: "3", activoId: apple.id, fecha, tipo: "compra", cantidad: "1", precio: "3000" }];

  it("dos años alcanzan para lo reciente: no se manda ni el año", () => {
    expect(anioDeLaPrimera(movs, "2026-12-31")).toBeNull();
    expect(anioDeLaPrimera([], "2026-12-31")).toBeNull();
    expect(desdeCuando()).toBe("2024-12-31");
  });
  it("lo comprado antes pide desde ese año, con unos días de margen por los feriados de enero", () => {
    expect(anioDeLaPrimera(compra("2022-05-10"), "2026-12-31")).toBe(2022);
    expect(desdeCuando(2022)).toBe("2021-12-15");
  });
  it("lo comprado justo hace dos años también, así no le falta la primera semana", () => {
    expect(anioDeLaPrimera(compra("2025-01-02"), "2026-12-31")).toBe(2025);
  });
  it("nunca menos de dos años, ni antes de que hubiera dólar MEP", () => {
    expect(desdeCuando(2026)).toBe("2024-12-31");
    expect(desdeCuando(2003)).toBe("2017-12-15");
  });
});

describe("/api/cartera/precios sin la fuente del dólar", () => {
  beforeEach(() => vaciarRespaldo());
  afterEach(() => vi.unstubAllGlobals());
  const pedir = () => GET(new Request("http://localhost/api/cartera/precios?ids=cedear:AAPL"));

  it("contesta un error que no se guarda en caché, así la página muestra que no pudo", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    const r = await pedir();
    expect(r.status).toBe(502);
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
  it("si antes la tuvo, sigue con el último dólar conocido", async () => {
    vi.stubGlobal("fetch", async (u: string | URL) => (String(u).includes("dolares/bolsa") ? Response.json([{ casa: "bolsa", compra: 1650, venta: 1660, fecha: "2026-12-23" }]) : new Response("", { status: 503 })));
    expect((await pedir()).status).toBe(200);
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    const r = await pedir();
    expect(r.status).toBe(200);
    expect(((await r.json()) as PreciosCartera).mep.at(-1)).toEqual(["2026-12-23", 1660]);
  });
});
