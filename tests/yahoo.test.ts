import { describe, expect, it } from "vitest";
import { tituloWallStreet } from "@/components/modules/mercados/indices";
import { aVelas, ruedaDeNuevaYork, ultimaRueda } from "@/lib/data/adapters/yahoo";
import { deLaUltimaRueda } from "@/lib/data/servicios/mercados";

/** Historia diaria de Yahoo → velas (para los CEDEARs sin historia en data912). */
describe("Yahoo: historia diaria a velas", () => {
  // 2026-11-18 y 19 a las 14:30 UTC (apertura de Nueva York), y un día sin cierre.
  const t = [1795012200, 1795098600, 1795185000];
  it("una vela por día, en orden; descarta los días sin cierre", () => {
    const v = aVelas(t, { open: [100, 102, null], high: [103, 104, null], low: [99, 101, null], close: [102, 103.5, null], volume: [1000, 2000, null] });
    expect(v).toEqual([
      { fecha: "2026-11-18", apertura: 100, maximo: 103, minimo: 99, cierre: 102, volumen: 1000 },
      { fecha: "2026-11-19", apertura: 102, maximo: 104, minimo: 101, cierre: 103.5, volumen: 2000 },
    ]);
  });
  it("si falta apertura, máximo o mínimo, usa el cierre; un día repetido queda una vez", () => {
    const v = aVelas([t[0]!, t[0]! + 60], { close: [50, 51] });
    expect(v).toEqual([{ fecha: "2026-11-18", apertura: 51, maximo: 51, minimo: 51, cierre: 51, volumen: 0 }]);
  });
});

/** Merval en Yahoo: la serie de 5 minutos trae todo el día de Nueva York; nos quedamos con la rueda de BYMA. */
describe("Yahoo: última rueda de un índice argentino", () => {
  const rueda = { abre: 11, cierra: 17.1, utcOffset: -3 };
  // Hora argentina → timestamp (UTC = AR + 3).
  const t = (dia: number, h: number, m = 0) => Date.UTC(2026, 10, dia, h + 3, m) / 1000;
  it("toma la última rueda con datos y, de base, el último dato de la rueda anterior", () => {
    const ts = [t(19, 9), t(19, 11), t(19, 16, 55), t(19, 20), t(20, 3), t(20, 11), t(20, 11, 5), t(20, 11, 10)];
    const v = [100, 100, 102, 102, 102, 101, null, 99.96];
    const r = ultimaRueda(ts, v, rueda);
    expect(r?.previo).toBe(102);
    expect(r?.puntos).toEqual([101, 99.96]);
    expect(r?.ultimo).toBe(99.96);
    expect(r?.variacion).toBeCloseTo(99.96 / 102 - 1, 10);
    expect(r?.hora).toBe(new Date(t(20, 11, 10) * 1000).toISOString());
  });
  it("antes de que abra el mercado, muestra la rueda anterior completa", () => {
    const ts = [t(18, 11), t(18, 16, 55), t(19, 11), t(19, 17), t(20, 9), t(20, 10)];
    const r = ultimaRueda(ts, [89, 90, 92, 95, 95, 95], rueda);
    expect(r).toMatchObject({ previo: 90, puntos: [92, 95], ultimo: 95 });
  });
  it("un domingo ignora los puntos quietos que publica Yahoo y usa los cierres oficiales (después de la rueda)", () => {
    // Jueves 19 y viernes 20 con rueda; el cierre oficial llega a las 19 h. Domingo 22: puntos quietos con el cierre del viernes.
    const ts = [t(19, 11), t(19, 17), t(19, 19), t(20, 3), t(20, 11), t(20, 17), t(20, 19), t(22, 11, 5), t(22, 11, 20)];
    const v = [100, 101, 100.5, 100.5, 99, 98, 98.5, 98.5, 98.5];
    const r = ultimaRueda(ts, v, rueda);
    expect(r).toMatchObject({ previo: 100.5, puntos: [99, 98, 98.5], ultimo: 98.5 });
    expect(r?.variacion).toBeCloseTo(98.5 / 100.5 - 1, 10);
  });
  it("sin una rueda anterior para comparar, no hay dato", () => {
    expect(ultimaRueda([t(20, 11), t(20, 12)], [1, 2], rueda)).toBeNull();
  });
});

/** Los índices de EE.UU. Valores reales del S&P 500 del 30/12/2026: 7.331,44 contra 7.393,40 → −0,84 %. */
describe("Yahoo: última rueda de un índice de EE.UU.", () => {
  // Hora de Nueva York (invierno, UTC−5) → timestamp.
  const ny = (dia: number, h: number, m = 0) => Date.UTC(2026, 11, dia, h + 5, m) / 1000;
  const grafico = (meta: object, puntos: [number, number | null][]) => ({ meta, timestamp: puntos.map(([t]) => t), indicators: { quote: [{ close: puntos.map(([, v]) => v) }] } });
  const meta = { chartPreviousClose: 7393.4, regularMarketPrice: 7331.44, regularMarketTime: ny(30, 16, 31) };
  const puntos: [number, number | null][] = [[ny(30, 9, 30), 7380], [ny(30, 9, 35), null], [ny(30, 15, 55), 7333], [ny(30, 16), 7331.4]];

  it("la variación es contra el cierre oficial anterior y la línea termina en el último valor", () => {
    const r = ruedaDeNuevaYork(grafico(meta, puntos))!;
    expect(r.variacion).toBeCloseTo(-0.00838, 5);
    expect(r).toMatchObject({ ultimo: 7331.44, previo: 7393.4, puntos: [7380, 7333, 7331.44], hora: "2026-12-30T21:31:00.000Z" });
  });
  it("sin recorrido, sin cierre anterior o con el valor de otro día, no hay dato", () => {
    expect(ruedaDeNuevaYork(grafico(meta, []))).toBeNull();
    expect(ruedaDeNuevaYork(grafico({ ...meta, chartPreviousClose: undefined }, puntos))).toBeNull();
    expect(ruedaDeNuevaYork(grafico({ ...meta, regularMarketTime: ny(29, 16, 31) }, puntos))).toBeNull();
  });
  it("una variación imposible no se muestra", () => {
    expect(ruedaDeNuevaYork(grafico({ ...meta, regularMarketPrice: 733.14 }, puntos))).toBeNull();
  });
});

describe("Wall Street en Mercados", () => {
  const indice = (ticker: string, hora: string) => ({ nombre: ticker, ticker, puntos: 1, variacion: 0, recorrido: { previo: 1, puntos: [1, 1] }, hora });
  const ayer = "2026-12-30T21:31:00.000Z";

  it("dice «hoy» solo si la rueda es de hoy; si no, de qué día es", () => {
    expect(tituloWallStreet(ayer, new Date("2026-12-30T23:50:00-03:00"))).toBe("Wall Street hoy");
    expect(tituloWallStreet(ayer, new Date("2026-12-31T09:00:00-03:00"))).toBe("Wall Street, cierre del 30\u00a0dic");
  });
  it("si uno quedó con el dato de la rueda anterior, no se mezcla con los de hoy", () => {
    const r = deLaUltimaRueda([indice("SPY", "2026-12-31T15:00:00.000Z"), indice("QQQ", ayer), indice("DIA", "2026-12-31T15:00:10.000Z")]);
    expect(r.map((i) => i.ticker)).toEqual(["SPY", "DIA"]);
    expect(deLaUltimaRueda([])).toEqual([]);
  });
});
