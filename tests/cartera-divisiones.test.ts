import { DIVISIONES_ACCIONES, DIVISIONES_CEDEARS } from "@data/ar/divisiones";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aDivision, conDivisiones, type Division } from "@/lib/calculos/activo";
import type { Activo, Movimiento } from "@/lib/calculos/cartera";
import { divisionesConocidas } from "@/lib/activos/divisiones";
import { interpretarArchivos } from "@/lib/cartera/brokers";
import { balanzMovimientos, notaTenencia, tickersCompletos } from "@/lib/cartera/brokers/balanz";
import { enCantidadesDeHoy, textoDivisiones } from "@/lib/cartera/divisiones";
import { COLUMNAS } from "@/lib/cartera/importar";
import { resultadoCartera, resultadoDeVentas } from "@/lib/cartera/resultado";
import { analizarCartera } from "@/lib/cartera/valuacion";
import { cierresDeHoy, variacionSinDivision, type PreciosCartera } from "@/lib/data/servicios/cartera";

/** YPF pasó de 1 a 10 el 3/8/2026: 83.000 el viernes, 8.105 el lunes. Cuentas hechas a mano. */
const HOY = "2026-12-31";
const YPF: Activo = { id: "accion:YPFD", tipo: "accion", nombre: "YPF", ticker: "YPFD", moneda: "ARS" };
const MSFT: Activo = { id: "cedear:MSFT", tipo: "cedear", nombre: "Microsoft", ticker: "MSFT", moneda: "ARS" };
const mov = (id: string, a: Activo, fecha: string, tipo: Movimiento["tipo"], cantidad: string, precio: string, mas: Partial<Movimiento> = {}): Movimiento => ({ id, activoId: a.id, fecha, tipo, cantidad, precio, ...mas });
const precios: PreciosCartera = {
  actuales: { "accion:YPFD": { precio: 6630, variacion: 0 }, "cedear:MSFT": { precio: 25_000, variacion: 0 } },
  historicos: {
    "accion:YPFD": [["2026-03-04", 5500], ["2026-03-11", 5400], ["2026-07-29", 8250], ["2026-08-05", 8000]],
    "cedear:MSFT": [["2020-10-14", 550], ["2022-11-09", 2650], ["2022-11-23", 2700]],
  },
  divisiones: { "accion:YPFD": [{ fecha: "2026-08-03", nuevas: 10, viejas: 1 }], "cedear:MSFT": DIVISIONES_CEDEARS.MSFT!.map(aDivision) },
  mep: [["2020-01-01", 100], [HOY, 1660]],
  mepDiario: [["2020-01-01", 100], [HOY, 1660]],
  ipc: [],
  pf30: [],
  mejores: { liquida: null, a30: null, lecaps: [] },
  asOf: `${HOY}T12:00:00Z`,
};
const una = (m: Movimiento) => enCantidadesDeHoy([m], precios).movimientos[0]!;

describe("cantidades de hoy", () => {
  it("10 YPF a $ 60.000 en marzo son 100 a $ 6.000: gana $ 63.000, no pierde $ 533.650", () => {
    const cargados = [mov("1", YPF, "2026-03-10", "compra", "10", "60000")];
    const { movimientos, cambios } = enCantidadesDeHoy(cargados, precios);
    expect(movimientos[0]).toMatchObject({ cantidad: "100", precio: "6000" });
    expect(cambios.get("1")).toEqual({ cantidad: "100", divisiones: [{ fecha: "2026-08-03", nuevas: 10, viejas: 1 }] });
    const a = analizarCartera([YPF], movimientos, precios, HOY);
    const { total } = resultadoCartera(a.posiciones, movimientos, [YPF], "ARS", precios.mepDiario, a.mep);
    expect([a.totalArs, total.costo.toNumber(), total.ganancia.toNumber()]).toEqual([663_000, 600_000, 63_000]);
    // Lo que se cargó no se toca.
    expect(cargados[0]).toMatchObject({ cantidad: "10", precio: "60000" });
  });
  it("lo comprado desde el día de la división ya está en cantidades de hoy", () => {
    for (const fecha of ["2026-08-03", "2026-10-01"]) expect(una(mov("1", YPF, fecha, "compra", "10", "8000"))).toMatchObject({ cantidad: "10", precio: "8000" });
  });
  it("una foto trae las cantidades del día de la foto, aunque la compra sea vieja", () => {
    const foto = (dia: string) => mov("1", YPF, "2026-03-10", "compra", "100", "6000", { nota: `Tenencia de tu captura al ${dia}` });
    expect(una(foto("20/12/2026")).cantidad).toBe("100");
    expect(una(foto("30/06/2026")).cantidad).toBe("1000");
  });
  it("si el precio cargado ya es el de hoy (el broker lo ajustó), no multiplica de nuevo", () => {
    expect(una(mov("1", YPF, "2026-03-10", "compra", "100", "5600"))).toMatchObject({ cantidad: "100", precio: "5600" });
  });
  it("sin el precio de esos días, vale la fecha de la compra", () => {
    const m = mov("1", YPF, "2026-05-20", "compra", "10", "5600");
    expect(una(m).cantidad).toBe("100");
  });
  it("dos divisiones seguidas: Microsoft de octubre de 2020 se multiplica por 6", () => {
    // $ 3.300 = 550 × 2 × 3.
    expect(una(mov("1", MSFT, "2020-10-15", "compra", "4", "3300"))).toMatchObject({ cantidad: "24", precio: "550" });
    expect(una(mov("1", MSFT, "2022-11-10", "compra", "4", "7950"))).toMatchObject({ cantidad: "12", precio: "2650" });
  });
  it("comprar 10, dividirse y vender 40: quedan 60, y la venta se mide contra lo que costaron esas 40", () => {
    const cargados = [mov("1", YPF, "2026-03-10", "compra", "10", "60000"), mov("2", YPF, "2026-09-01", "venta", "40", "7000")];
    const { movimientos } = enCantidadesDeHoy(cargados, precios);
    expect(analizarCartera([YPF], movimientos, precios, HOY).posiciones[0]!.cantidad.toNumber()).toBe(60);
    expect(resultadoDeVentas(movimientos, [YPF]).get("2")!.ganancia.toNumber()).toBe(40_000);
  });
  it("los dividendos son plata: no cambian. Sin divisiones, devuelve la misma lista", () => {
    expect(una(mov("1", YPF, "2026-03-10", "dividendo", "5000", "1")).cantidad).toBe("5000");
    const lista = [mov("1", YPF, "2026-03-10", "compra", "10", "60000")];
    expect(enCantidadesDeHoy(lista, { ...precios, divisiones: undefined }).movimientos).toBe(lista);
  });
  it("se dice en palabras", () => {
    // La fecha lleva espacios que no se cortan.
    const texto = (v: Division[]) => textoDivisiones(v).replace(/\u00a0/g, " ");
    expect(texto([{ fecha: "2026-08-03", nuevas: 10, viejas: 1 }])).toBe("cada una pasó a ser 10 el 3 ago 2026");
    expect(texto([{ fecha: "2022-11-17", nuevas: 15, viejas: 4 }])).toBe("cada 4 pasaron a ser 15 el 17 nov 2022");
    expect(textoDivisiones(DIVISIONES_CEDEARS.MSFT!.map(aDivision))).toBe("se dividió 2 veces desde entonces");
  });
});

describe("la historia en unidades de hoy", () => {
  const serie = (...c: number[]) => c.map((cierre, i) => ({ fecha: `2026-08-${String(i + 1).padStart(2, "0")}`, cierre }));
  const cierres = (r: { serie: { cierre: number }[] }) => r.serie.map((p) => Math.round(p.cierre));
  /** Con la tabla armada antes de esas fechas: lo que salte después puede ser una división nueva. */
  const detectar = (s: { fecha: string; cierre: number }[]) => conDivisiones(s, [], "2026-07-31");
  const AL = "2026-12-31";
  const diez = { fecha: "2026-08-03", nuevas: 10, viejas: 1 };

  it("la conocida corrige el precio si la fuente no lo hizo, y no lo toca si ya venía ajustado", () => {
    expect(cierres(conDivisiones(serie(82000, 83000, 8105, 8200), [diez], AL))).toEqual([8200, 8300, 8105, 8200]);
    const ajustada = conDivisiones(serie(8200, 8300, 8105, 8200), [diez], AL);
    expect(cierres(ajustada)).toEqual([8200, 8300, 8105, 8200]);
    expect(ajustada.divisiones).toEqual([diez]);
  });
  it("una que no conocemos se detecta sola, el mismo día si es de 3 o más", () => {
    const r = detectar(serie(80000, 81000, 80500, 82000, 83000, 8105));
    expect(r.divisiones).toEqual([{ ...diez, fecha: "2026-08-06" }]);
    expect(cierres(r)).toEqual([8000, 8100, 8050, 8200, 8300, 8105]);
  });
  it("a la mitad: espera cuatro ruedas, porque puede ser un día roto", () => {
    expect(detectar(serie(98, 99, 101, 100, 102, 51)).divisiones).toEqual([]);
    expect(detectar(serie(98, 99, 101, 100, 102, 51, 52, 51, 50)).divisiones).toEqual([{ fecha: "2026-08-06", nuevas: 2, viejas: 1 }]);
  });
  it("una caída de verdad no es una división (Avis, −48 % el 23/4/2026)", () => {
    const avis = detectar(serie(37000, 38100, 38900, 39420, 24950, 12980, 11790, 12000, 11900));
    expect(avis.divisiones).toEqual([]);
    expect(avis.serie).toHaveLength(9);
  });
  it("cada 3 pasan a ser 1", () => {
    const r = detectar(serie(98, 99, 101, 102, 100, 300, 303, 301, 299));
    expect(r.divisiones).toEqual([{ fecha: "2026-08-06", nuevas: 1, viejas: 3 }]);
    expect(cierres(r)).toEqual([294, 297, 303, 306, 300, 300, 303, 301, 299]);
  });
  it("antes de un salto sin explicación, corta", () => {
    expect(cierres(detectar(serie(100, 100, 40, 41, 40, 42)))).toEqual([40, 41, 40, 42]);
  });
  it("un papel que no operaba y vuelve con otro precio no se dividió: se corta y la cantidad no cambia", () => {
    const r = detectar(serie(2646, 2646, 2646, 2646, 2646, 29782, 29500, 28627, 28840));
    expect(r.divisiones).toEqual([]);
    expect(cierres(r)).toEqual([29782, 29500, 28627, 28840]);
  });
  it("antes de la fecha de la tabla no se detecta nada: vale solo lo verificado", () => {
    expect(conDivisiones(serie(80000, 81000, 80500, 82000, 83000, 8105), [], AL).divisiones).toEqual([]);
  });
  it("la conocida puede verse unos días después, si el papel opera poco: se cuenta una sola vez", () => {
    const r = conDivisiones(serie(82000, 83000, 83000, 83000, 8105, 8200), [diez], "2026-07-31");
    expect(r.divisiones).toEqual([diez]);
    expect(cierres(r)).toEqual([8200, 8300, 8300, 8300, 8105, 8200]);
  });
});

describe("el día en que se divide", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2027-02-01T18:00:00Z") }));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const historia = (c: number[]) => vi.stubGlobal("fetch", async () => Response.json(c.map((x, i) => ({ date: `2027-01-${25 + i}`, o: x, h: x, l: x, c: x, v: 1 }))));

  it("la historia todavía no lo tiene, el precio de ahora sí", async () => {
    historia([80000, 81000, 82000, 81500, 83000]);
    const r = await cierresDeHoy("stocks", "PRUEBA", 8105);
    expect(r.divisiones).toEqual([{ fecha: "2027-02-01", nuevas: 10, viejas: 1 }]);
    expect(r.serie.at(-1)).toEqual({ fecha: "2027-01-29", cierre: 8300 });
    expect(variacionSinDivision(-0.9, r.divisiones, r.ultima)).toBeCloseTo(0, 10);
  });
  it("si data912 no lo tiene, usa el mismo papel en BYMA según Yahoo", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      String(url).includes("yahoo")
        ? Response.json({ chart: { result: [{ meta: { currency: "ARS" }, timestamp: [25, 26, 27, 28, 29].map((x) => Date.UTC(2027, 0, x, 15) / 1000), indicators: { quote: [{ open: [80, 81, 82, 81, 83], high: [80, 81, 82, 81, 83], low: [80, 81, 82, 81, 83], close: [80, 81, 82, 81, 83], volume: [1, 1, 1, 1, 1] }] } }] } })
        : Response.json({ Error: "Nahh no tengo ese ticker loko" }),
    );
    expect((await cierresDeHoy("cedears", "PRUEBA3", 84, "2025-01-31")).serie.map((p) => p.cierre)).toEqual([80, 81, 82, 81, 83]);
    expect((await cierresDeHoy("cedears", "PRUEBA3", 84)).serie).toEqual([]);
  });
  it("por un ticker que no cotiza no le pregunta a Yahoo", async () => {
    const pedidos: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => (pedidos.push(String(url)), Response.json({ Error: "Nahh no tengo ese ticker loko" })));
    await cierresDeHoy("cedears", "PRUEBA4", undefined, "2025-01-31");
    expect(pedidos.filter((u) => u.includes("yahoo"))).toEqual([]);
  });
  it("un precio que no se entiende con la historia no la borra", async () => {
    historia([8000, 8100, 8200, 8150, 8300]);
    const r = await cierresDeHoy("stocks", "PRUEBA2", 83000);
    expect(r.divisiones).toEqual([]);
    expect(r.serie).toHaveLength(5);
  });
  it("una suba o baja común no se corrige", () => {
    expect(variacionSinDivision(-0.03, [{ fecha: "2027-02-01", nuevas: 10, viejas: 1 }], "2027-02-01")).toBe(-0.03);
    expect(variacionSinDivision(-0.9, [{ fecha: "2025-08-03", nuevas: 10, viejas: 1 }], "2027-02-01")).toBe(-0.9);
  });
});

describe("al subir una foto o el archivo del broker", () => {
  const COLS = ["Descripcion", "Ticker", "Tipo de Instrumento", "Concertacion", "Cantidad", "Precio", "Liquidacion", "Moneda", "Importe"];
  const boleto = (n: number, op: "COMPRA" | "VENTA", fecha: string, cantidad: string, precio: string) => [`Boleto / ${n} / ${op} / 1 / YPFD / $`, "YPFD", "Acciones", fecha, cantidad, precio, fecha, "Pesos", ""];
  const compra = boleto(1, "COMPRA", "2026-03-10", "10", "60000");
  const venta = boleto(2, "VENTA", "2026-09-01", "-40", "7000");
  const vacia = { activos: [], movimientos: [] };
  let n = 0;
  const importar = (archivos: Parameters<typeof interpretarArchivos>[0], cartera: Parameters<typeof interpretarArchivos>[1] = vacia) => {
    const r = interpretarArchivos(archivos, cartera, HOY, () => `n${++n}`, precios);
    if (!r.ok) throw new Error(r.error);
    return r;
  };
  const foto = (cantidad: string) => ({
    nombre: "foto.png",
    formato: "captura-tenencia" as const,
    fecha: HOY,
    filas: [COLUMNAS, ["2026-06-01", "compra", "YPF", "YPFD", "accion", "ARS", cantidad, "6000", "", notaTenencia(HOY, "tu captura"), "", ""]],
  });
  const guardada = { activos: [YPF], movimientos: [mov("1", YPF, "2026-03-10", "compra", "10", "60000")] };

  it("vender 40 de las 100 que salieron de 10 no es vender de más", () => {
    const r = importar([{ nombre: "movimientos.xlsx", filas: [COLS, venta] }], guardada);
    expect(r.filas[0]!.motivos.join(" ")).not.toMatch(/Vendés más/);
    const deMas = importar([{ nombre: "movimientos.xlsx", filas: [COLS, boleto(3, "VENTA", "2026-09-01", "-140", "7000")] }], guardada);
    expect(deMas.filas[0]!.motivos.join(" ")).toMatch(/Vendés más/);
  });
  it("una foto con 100 y una compra guardada de 10 es lo mismo: no pide movimientos que no faltan", () => {
    expect(importar([foto("100")], guardada).filas[0]).toMatchObject({ estado: "repetida", motivos: ["Ya está en tu cartera, con la misma cantidad."] });
    expect(importar([foto("130")], guardada).filas[0]!.motivos[0]).toMatch(/En tu cartera hay 100 YPFD y en la captura, 130/);
  });
  it("con la foto y el archivo, entra cada compra y venta en vez del promedio", () => {
    const r = importar([foto("60"), { nombre: "movimientos.xlsx", filas: [COLS, compra, venta] }]);
    const entran = r.filas.filter((f) => f.movimiento && (f.estado === "lista" || f.estado === "aviso"));
    expect(entran.map((f) => [f.movimiento!.tipo, f.movimiento!.cantidad])).toEqual([["compra", "10"], ["venta", "40"]]);
    expect(enCantidadesDeHoy(entran.map((f) => f.movimiento!), precios).movimientos.map((m) => m.cantidad)).toEqual(["100", "40"]);
  });
  it("si no cierra, queda la foto: falta una compra", () => {
    expect(tickersCompletos([{ ticker: "YPFD", moneda: "ARS", cantidad: "75", fecha: HOY }], balanzMovimientos([COLS, compra, venta], null).filas.slice(1))).toEqual(new Set());
  });
  it("la fracción se paga en plata: 10 de Marsh son 37,5 y quedan 37", () => {
    const fila = ["2022-03-10", "compra", "", "MRSH", "cedear", "ARS", "10", "3000", "", "", "", ""];
    const tenencia = { ticker: "MRSH", moneda: "ARS", fecha: HOY };
    expect(tickersCompletos([{ ...tenencia, cantidad: "37" }], [fila])).toEqual(new Set(["MRSH"]));
    expect(tickersCompletos([{ ...tenencia, cantidad: "36" }], [fila])).toEqual(new Set());
  });
});

describe("la tabla", () => {
  it("un ticker cualquiera no tiene divisiones", () => {
    for (const t of ["", "NOEXISTE", "constructor", "__proto__"]) expect(divisionesConocidas("cedear", t)).toEqual([]);
    expect(divisionesConocidas("bono", "AL30")).toEqual([]);
    expect(divisionesConocidas("accion", "ypfd")).toEqual([{ fecha: "2026-08-03", nuevas: 10, viejas: 1 }]);
  });
  it("fechas en orden y relaciones que cambian algo", () => {
    for (const [ticker, lista] of [...Object.entries(DIVISIONES_CEDEARS), ...Object.entries(DIVISIONES_ACCIONES)]) {
      const fechas = lista.map(([f]) => f);
      expect(fechas, ticker).toEqual([...new Set(fechas)].sort());
      for (const [fecha, relacion] of lista) {
        const { nuevas, viejas } = aDivision([fecha, relacion]);
        expect(fecha, ticker).toMatch(/^20\d\d-\d\d-\d\d$/);
        expect(Math.abs(Math.log(nuevas / viejas)), `${ticker} ${relacion}`).toBeGreaterThan(Math.log(1.5));
      }
    }
  });
});
