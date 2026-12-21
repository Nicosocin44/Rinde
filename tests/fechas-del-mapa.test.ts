import { describe, expect, it } from "vitest";
import { diaDe, fechaDeCambio, type FechasDelMapa } from "@/lib/fechas-del-mapa";

const esCripto = (t: string) => t === "BTC";
// Sábado 19/12/2026: la última rueda fue la del viernes.
const F: FechasDelMapa = {
  hoy: "2026-12-19",
  dolar: "2026-12-19T13:00:00.000Z",
  historico: "2026-12-18",
  rueda: "2026-12-18T20:00:00.000Z",
  cuentas: "2026-12-17",
  noticias: "2026-12-19T11:20:00Z",
  inversores: { buffett: "2026-11-14", ackman: "2026-11-16" },
};
const fecha = (ruta: string, f = F) => fechaDeCambio(ruta, f, esCripto);

describe("La fecha de cada página en el mapa del sitio", () => {
  it("las fichas y Mercados llevan el día de la última rueda, no el de hoy", () => {
    for (const r of ["/activo/AAPL", "/activo/AL30", "/mercados", "/mercados/bonos", "/pesos/lecaps"]) expect(fecha(r)).toBe("2026-12-18");
  });

  it("cripto opera todos los días", () => {
    expect(fecha("/activo/BTC")).toBe("2026-12-19");
    expect(fecha("/mercados/cripto")).toBe("2026-12-19");
  });

  it("cada inversor lleva la de su último informe, y la lista, la más nueva", () => {
    expect(fecha("/mercados/inversores/buffett")).toBe("2026-11-14");
    expect(fecha("/mercados/inversores")).toBe("2026-11-16");
  });

  it("sin una fecha verdadera, no va ninguna", () => {
    for (const r of ["/legal", "/aprender", "/calculadoras/tasas", "/pesos/plazo-fijo", "/pesos/fci"]) expect(fecha(r)).toBeUndefined();
    expect(fecha("/mercados/inversores/nadie")).toBeUndefined();
    expect(fecha("/mercados", { ...F, rueda: null })).toBeUndefined();
    expect(fecha("/mercados", { ...F, rueda: "cualquier cosa" })).toBeUndefined();
  });

  it("nunca una fecha futura", () => {
    expect(fecha("/mercados", { ...F, rueda: "2026-12-21" })).toBeUndefined();
  });

  it("el día es el de Argentina: las 22:30 del jueves no son viernes", () => {
    expect(diaDe("2026-12-18T01:30:00Z")).toBe("2026-12-17");
    expect(diaDe("2026-12-18")).toBe("2026-12-18");
  });
});
