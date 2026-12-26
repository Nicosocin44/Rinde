import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pais } from "@/config/countries/ar";
import { evaluar, type Alerta } from "@/lib/alertas/evaluar";
import { sinPuntasRotas } from "@/lib/data/adapters/argentinadatos";
import { vaciarRespaldo } from "@/lib/data/cache";
import { fotoMercado } from "@/lib/data/servicios/alertas";
import { cargarCotizaciones, cargarHistorico, cargarRanking } from "@/lib/data/servicios/dolar";
import { armarPulso, resumenDelDia } from "@/lib/data/servicios/inicio";
import type { CotizacionDolar, ProveedorDolar } from "@/lib/data/types";
import { elegirDolarFinanciero, puntasPlausibles, type PrecioDolar } from "@/lib/data/validacion";
import { armarDolar } from "@/lib/instagram/dolar";

/**
 * MEP y CCL que no son creíbles. El caso real: el 24/12/2026 a las 16:42, en una rueda corta, DolarAPI dio el MEP a
 * 1.597 / 1.928,80 (20,8 % entre puntas) y el sitio mostró "MEP $ 1.928,80, +15,24 %". CriptoYa lo tenía a 1.664,79.
 */

const limites = pais.bandas.dolarFinanciero;
const AHORA = new Date("2026-12-24T19:42:00Z");
const p = (venta: number, compra: number | null = null, asOf = "2026-12-24T19:05:00.000Z"): PrecioDolar => ({ venta, compra, asOf });
const ROTO = p(1928.8, 1597);
const CRIPTOYA = p(1664.79, null, "2026-12-24T19:40:00.000Z");
const CIERRE = p(1663.1, 1655.9, "2026-12-23T20:00:00.000Z");

describe("puntasPlausibles", () => {
  it("rechaza el MEP del 24/12/2026 y el CCL del 24/12/2024", () => {
    expect(puntasPlausibles(1597, 1928.8, limites.spreadMax)).toBe(false);
    expect(puntasPlausibles(1028.6, 1198.8, limites.spreadMax)).toBe(false);
  });

  it("acepta los días reales más abiertos: el MEP del 31/10/2023 (4,03 %) y el CCL cruzado del 16/04/2024 (−4 %)", () => {
    expect(puntasPlausibles(817.87, 850.8, limites.spreadMax)).toBe(true);
    expect(puntasPlausibles(1090.7, 1046.6, limites.spreadMax)).toBe(true);
  });

  it("sin punta compradora no hay qué comparar; sin precio no hay dato", () => {
    expect(puntasPlausibles(null, 1664.79, limites.spreadMax)).toBe(true);
    expect(puntasPlausibles(0, 1664.79, limites.spreadMax)).toBe(true);
    for (const malo of [0, -1, NaN, Infinity]) expect(puntasPlausibles(1600, malo, limites.spreadMax)).toBe(false);
  });
});

describe("elegirDolarFinanciero", () => {
  const elegir = (e: Partial<Parameters<typeof elegirDolarFinanciero>[0]>) => elegirDolarFinanciero({ principal: null, alternativa: null, cierreAnterior: 1663.1, ultimoValido: CIERRE, ...e }, limites);

  it("un día normal queda DolarAPI, con sus dos puntas", () => {
    const normal = p(1668, 1660);
    expect(elegir({ principal: normal, alternativa: CRIPTOYA })).toEqual({ precio: normal, origen: "principal", motivo: null });
  });

  it("puntas rotas: sale el de CriptoYa", () => {
    const r = elegir({ principal: ROTO, alternativa: CRIPTOYA });
    expect(r.precio).toEqual(CRIPTOYA);
    expect(r.origen).toBe("otra_fuente");
    expect(r.motivo).toMatch(/puntas/);
  });

  it("puntas rotas y sin CriptoYa: el último válido, con su hora", () => {
    expect(elegir({ principal: ROTO })).toMatchObject({ precio: CIERRE, origen: "ultimo_valido" });
  });

  it("sin nada válido no inventa: null", () => {
    expect(elegir({ principal: ROTO, ultimoValido: null })).toMatchObject({ precio: null, origen: null });
  });

  it("puntas normales pero lejos de CriptoYa: gana la que está más cerca del cierre anterior", () => {
    expect(elegir({ principal: p(1928.8, 1920), alternativa: CRIPTOYA }).origen).toBe("otra_fuente");
    expect(elegir({ principal: p(1668, 1660), alternativa: p(1928.8) }).origen).toBe("principal");
  });

  it("una devaluación real se muestra: +20 % en un día, si las dos fuentes lo dicen (PASO de 2019)", () => {
    expect(elegir({ principal: p(54.52, 54.2), alternativa: p(54.9), cierreAnterior: 45.28 }).origen).toBe("principal");
  });

  it("un salto de más de 10 % que nadie confirma no se muestra", () => {
    expect(elegir({ principal: p(1928.8, 1920) })).toMatchObject({ precio: CIERRE, origen: "ultimo_valido" });
    // Las dos fuentes saltan, pero no coinciden entre sí.
    expect(elegir({ principal: p(2200, 2190), alternativa: p(1928.8) }).origen).toBe("ultimo_valido");
    expect(elegir({ principal: p(1900, 1890), alternativa: p(2200) }).origen).toBe("ultimo_valido");
    // Con las puntas rotas, tampoco vale una CriptoYa que saltó.
    expect(elegir({ principal: ROTO, alternativa: p(1928.8) }).origen).toBe("ultimo_valido");
  });

  it("sin cierre anterior ni otra fuente, alcanza con que las puntas sean normales", () => {
    expect(elegir({ principal: p(1668, 1660), cierreAnterior: null, ultimoValido: null }).origen).toBe("principal");
  });
});

// ───────────────────────── Con las respuestas reales de ese día ─────────────────────────

type Dolar = { casa: string; nombre: string; compra: number | null; venta: number; fechaActualizacion: string };
const T = "2026-12-24T19:05:00.000Z";
const DOLARAPI: Dolar[] = [
  { casa: "oficial", nombre: "Oficial", compra: 1605, venta: 1655, fechaActualizacion: "2026-12-24T16:05:00.000Z" },
  { casa: "blue", nombre: "Blue", compra: 1685, venta: 1705, fechaActualizacion: T },
  { casa: "bolsa", nombre: "Bolsa", compra: 1597, venta: 1928.8, fechaActualizacion: T },
  { casa: "contadoconliqui", nombre: "Contado con liquidación", compra: 1748.8, venta: 1751.3, fechaActualizacion: T },
];
const seg = (iso: string) => Date.parse(iso) / 1000;
const criptoYa = (mep: number, hora = "2026-12-24T19:40:00Z") => {
  const c = (price: number) => ({ price, variation: 0, timestamp: seg(hora) });
  const puntas = { ask: 1750, bid: 1740, variation: 0, timestamp: seg(hora) };
  return {
    oficial: c(1655), blue: puntas, mayorista: c(1630), tarjeta: c(2151.5), cripto: { usdt: puntas, usdc: puntas },
    mep: { al30: { "24hs": c(mep), ci: c(mep) } },
    ccl: { al30: { "24hs": c(1749.76), ci: c(1749.76) } },
  };
};
const cierre = (casa: string, fecha: string, compra: number, venta: number) => ({ casa, fecha, compra, venta });
const HISTORICOS: Record<string, ReturnType<typeof cierre>[]> = {
  bolsa: [cierre("bolsa", "2026-12-21", 1657.3, 1672.6), cierre("bolsa", "2026-12-22", 1662.6, 1673.7), cierre("bolsa", "2026-12-23", 1655.9, 1663.1)],
  contadoconliqui: [cierre("contadoconliqui", "2026-12-23", 1748.8, 1751.3)],
  oficial: [cierre("oficial", "2026-12-22", 1605, 1655), cierre("oficial", "2026-12-23", 1605, 1655)],
};

/** Contesta como las fuentes; lo que no está, como una fuente caída. */
let fuentes: { dolarapi: Dolar[]; criptoya: unknown; historicos: typeof HISTORICOS };
const pedir = vi.fn(async (entrada: string | URL | Request) => {
  const url = String(entrada);
  const cuerpo =
    url === "https://dolarapi.com/v1/dolares" ? fuentes.dolarapi
    : url === "https://criptoya.com/api/dolar" ? fuentes.criptoya
    : url === "https://criptoya.com/api/bancostodos" ? { bna: { ask: 1655, totalAsk: 1655, bid: 1605, totalBid: 1605, time: seg("2026-12-24T19:30:00Z") } }
    : url.includes("/cotizaciones/dolares/") ? fuentes.historicos[url.split("/").at(-1)!]
    : undefined;
  return cuerpo ? Response.json(cuerpo) : new Response("caída", { status: 503 });
});

const mepDe = async () => {
  const r = await cargarCotizaciones();
  if (!r.ok) throw new Error(r.error);
  return { r, mep: r.data.find((c) => c.id === "mep") };
};

describe("el 24/12/2026 de punta a punta", () => {
  beforeEach(() => {
    vaciarRespaldo();
    fuentes = { dolarapi: DOLARAPI, criptoya: criptoYa(1664.79), historicos: HISTORICOS };
    vi.useFakeTimers({ now: AHORA, toFake: ["Date"] });
    vi.stubGlobal("fetch", pedir);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("el MEP sale de CriptoYa, contra el cierre del 23; el CCL sigue siendo el de DolarAPI", async () => {
    const { r, mep } = await mepDe();
    expect(mep).toMatchObject({ venta: 1664.79, compra: null, respaldo: "otra_fuente", asOf: "2026-12-24T19:40:00.000Z" });
    expect(mep!.variacion).toBeCloseTo(1664.79 / 1663.1 - 1, 10);
    expect(mep!.brecha).toBeCloseTo(1664.79 / 1655 - 1, 10);
    expect(Math.max(...mep!.serie)).toBeLessThan(1700);
    expect(r.data.find((c) => c.id === "ccl")).toMatchObject({ venta: 1751.3, compra: 1748.8 });
    expect(r.data.find((c) => c.id === "ccl")).not.toHaveProperty("respaldo");
    expect(r.excluded).toEqual([{ id: "MEP de DolarAPI", reason: "Las puntas están demasiado lejos una de la otra" }]);
    expect(r.status).toBe("live");
  });

  it("sin CriptoYa: el cierre del 23, con su fecha, sin variación del día y como desactualizado", async () => {
    fuentes.criptoya = undefined;
    const { r, mep } = await mepDe();
    expect(mep).toMatchObject({ venta: 1663.1, compra: 1655.9, variacion: null, respaldo: "ultimo_valido", asOf: "2026-12-23T20:00:00.000Z" });
    expect(r).toMatchObject({ status: "stale", asOf: "2026-12-23T20:00:00.000Z" });
    expect(armarPulso(r.ok ? r.data : null, null, null).mep).toEqual({ valor: 1663.1, variacion: null, ultimoDato: "2026-12-23T20:00:00.000Z" });
    expect(resumenDelDia(r.ok ? r.data : null, null, null).join(" ")).not.toContain("MEP");
  });

  it("un precio viejo de CriptoYa no cuenta (deja publicados los de bonos que no operan)", async () => {
    fuentes.criptoya = criptoYa(1536.01, "2026-06-26T17:00:00Z");
    expect((await mepDe()).mep).toMatchObject({ venta: 1663.1, respaldo: "ultimo_valido" });
  });

  it("si hoy ya hubo un precio válido, ese es el último y no el cierre de ayer", async () => {
    fuentes.dolarapi = DOLARAPI.map((d) => (d.casa === "bolsa" ? { ...d, compra: 1670, venta: 1676, fechaActualizacion: "2026-12-24T18:00:00.000Z" } : d));
    expect((await mepDe()).mep).toMatchObject({ venta: 1676 });
    fuentes = { ...fuentes, dolarapi: DOLARAPI, criptoya: undefined };
    expect((await mepDe()).mep).toMatchObject({ venta: 1676, respaldo: "ultimo_valido", asOf: "2026-12-24T18:00:00.000Z" });
  });

  it("si DolarAPI no trae el MEP, también sale de CriptoYa; sin nada, no aparece y el resto sí", async () => {
    fuentes.dolarapi = DOLARAPI.filter((d) => d.casa !== "bolsa");
    expect((await mepDe()).mep).toMatchObject({ venta: 1664.79, respaldo: "otra_fuente" });
    vaciarRespaldo();
    fuentes = { ...fuentes, criptoya: undefined, historicos: {} };
    const { r, mep } = await mepDe();
    expect(mep).toBeUndefined();
    expect(r.data.map((c) => c.id)).toEqual(["oficial", "ccl", "blue"]);
  });

  it("alertas: 'MEP por encima de $ 1.800' no se dispara, ni con CriptoYa ni con el último válido", async () => {
    const alerta = (condicion: "mayor" | "menor", valor: number): Alerta => ({ id: "a", tipo: "precio", dolar: "mep", condicion, valor, creada: "2026-12-01T12:00:00Z", activa: true });
    const conCriptoYa = await fotoMercado();
    expect(conCriptoYa.dolares.mep).toBe(1664.79);
    expect(evaluar(alerta("mayor", 1800), conCriptoYa).cumplida).toBe(false);
    fuentes.criptoya = undefined;
    vaciarRespaldo();
    const conCierre = await fotoMercado();
    expect(conCierre.dolares.mep).toBeUndefined();
    expect(conCierre.dolares.ccl).toBe(1751.3);
    // El cierre de ayer cumpliría esta, pero no es un precio de ahora: queda sin dato y no cambia de estado.
    expect(evaluar(alerta("menor", 1670), conCierre)).toMatchObject({ cumplida: false, sinDato: true });
  });

  it("ranking: el MEP en un broker no aparece con las puntas rotas, y vuelve cuando son normales", async () => {
    const especiales = async () => {
      const r = await cargarRanking("USD");
      return r.ok ? r.data.especiales.map((e) => [e.id, e.compras, e.vendes]) : null;
    };
    expect(await especiales()).toEqual([]);
    fuentes.dolarapi = DOLARAPI.map((d) => (d.casa === "bolsa" ? { ...d, compra: 1660, venta: 1668 } : d));
    expect(await especiales()).toEqual([["mep-broker", 1668, 1660]]);
  });

  it("histórico: si ArgentinaDatos guarda el día roto (y lo repite el feriado), no llega a la serie", async () => {
    fuentes.historicos = { ...HISTORICOS, blue: [cierre("blue", "2026-12-23", 1685, 1705)], bolsa: [...HISTORICOS.bolsa!, ...["2026-12-24", "2026-12-25", "2026-12-26"].map((f) => cierre("bolsa", f, 1597, 1928.8))] };
    const h = await cargarHistorico();
    expect(h.ok && h.data.mep.map((x) => x.fecha)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
    expect(h.ok && h.data.brecha.at(-1)?.fecha).toBe("2026-12-23");
    // Y la variación del día siguiente se mide contra el 23, no contra 1.928,80.
    vi.setSystemTime(new Date("2026-12-28T15:00:00Z"));
    fuentes.dolarapi = DOLARAPI.map((d) => ({ ...d, ...(d.casa === "bolsa" ? { compra: 1665, venta: 1670 } : {}), fechaActualizacion: "2026-12-28T14:55:00.000Z" }));
    fuentes.criptoya = criptoYa(1668, "2026-12-28T14:58:00Z");
    const { mep } = await mepDe();
    expect(mep!.variacion).toBeCloseTo(1670 / 1663.1 - 1, 10);
  });

  it("Instagram: con el último válido no arma la pieza; con CriptoYa, sí", async () => {
    const proveedor = { id: "x", nombre: "Banco Ejemplo", compras: 1655 } as ProveedorDolar;
    const datos = async (): Promise<CotizacionDolar[]> => (await mepDe()).r.data;
    expect(armarDolar(await datos(), proveedor)?.contenido.cifra).toContain("1.664,79");
    fuentes.criptoya = undefined;
    vaciarRespaldo();
    expect(armarDolar(await datos(), proveedor)).toBeNull();
  });
});

describe("sinPuntasRotas", () => {
  it("saca solo los días rotos y no toca los demás", () => {
    const dias = [cierre("contadoconliqui", "2024-12-23", 1165, 1170), cierre("contadoconliqui", "2024-12-24", 1028.6, 1198.8), { ...cierre("contadoconliqui", "2024-12-26", 0, 1189), compra: null }];
    expect(sinPuntasRotas(dias).map((d) => d.fecha)).toEqual(["2024-12-23", "2024-12-26"]);
  });
});
