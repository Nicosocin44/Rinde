import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hoyAR } from "@/lib/calculos";
import { vaciarRespaldo } from "@/lib/data/cache";
import { cargarActivo } from "@/lib/data/servicios/activo";
import { cargarOpciones } from "@/lib/data/servicios/opciones";

/**
 * La página de opciones y las fichas de acciones y CEDEARs decían "Cierre del 27 dic", un domingo, con los precios del
 * jueves 24: ponían la hora del pedido. Un día sin rueda, data912 repite el último cierre con volumen 0 (visto el
 * domingo 27/12/2026: GGAL a $ 5.605, el cierre del 24).
 */

const fila = (symbol: string, c: number, v: number) => ({ symbol, q_bid: null, px_bid: null, px_ask: null, q_ask: null, v, q_op: v > 0 ? 526 : 0, c, pct_change: -0.53 });

/** data912 con los precios y el volumen dados; las demás fuentes, caídas. */
const responder = (volumen: number) =>
  vi.stubGlobal("fetch", async (url: string | URL) => {
    const u = String(url);
    if (u.includes("data912.com/live/arg_options")) return Response.json([fila("GFGC5600FE", 400, volumen), fila("GFGV5600FE", 350, volumen)]);
    if (u.includes("data912.com/live/arg_stocks")) return Response.json([fila("GGAL", 5605, volumen)]);
    if (u.includes("data912.com/live/arg_cedears")) return Response.json([fila("SPY", 21680, volumen)]);
    if (u.includes("data912.com")) return Response.json([]);
    return new Response("", { status: 503 });
  });

const casos = [
  ["el domingo, el cierre del jueves 24", "2026-12-27T18:24", 0, "2026-12-24", "close"],
  ["con la rueda abierta, el precio de hoy, demorado", "2026-12-17T15:00", 1000, "2026-12-17", "delayed"],
  ["después del cierre, el cierre de hoy", "2026-12-17T18:30", 1000, "2026-12-17", "close"],
  ["antes de que abra, el de ayer, aunque data912 siga trayendo el volumen", "2026-12-18T08:00", 1000, "2026-12-17", "close"],
] as const;

describe.each([
  ["opciones de GGAL", () => cargarOpciones("GGAL")],
  ["ficha de GGAL", () => cargarActivo("GGAL")],
  ["ficha del CEDEAR de SPY", () => cargarActivo("SPY")],
])("de qué día es el precio: %s", (_, cargar) => {
  beforeEach(() => {
    vaciarRespaldo();
    vi.useFakeTimers({ toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(casos)("%s", async (_, ahora, volumen, dia, estado) => {
    vi.setSystemTime(new Date(`${ahora}:00-03:00`));
    responder(volumen);
    const r = await cargar();
    if (!r?.ok) throw new Error("no cargó");
    expect(hoyAR(new Date(r.asOf))).toBe(dia);
    expect(r.status).toBe(estado);
  });
});
