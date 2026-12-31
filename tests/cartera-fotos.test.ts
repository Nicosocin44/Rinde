import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { describe, expect, it } from "vitest";
import { interpretarArchivos } from "@/lib/cartera/brokers";
import { leerNotaTenencia, primeraCompraSubida } from "@/lib/cartera/brokers/balanz";
import { ajustarFotos, filasDeLectura, instrucciones, LecturaFoto, type MovimientoLeido, type PosicionLeida } from "@/lib/cartera/fotos/lectura";
import { archivosDeFotos, filasDePosiciones, type Desde, type FotoLeida } from "@/lib/cartera/fotos/tenencia";
import { esImagen } from "@/lib/cartera/fotos/servidor";
import { COLUMNAS } from "@/lib/cartera/importar";

const mov = (m: Partial<MovimientoLeido>): MovimientoLeido => ({
  fecha: "2026-12-15",
  tipo_movimiento: "compra",
  activo: "",
  ticker: "",
  tipo_activo: "cedear",
  moneda: "ARS",
  cantidad: "",
  precio: "",
  monto_total: "",
  comision: "",
  duda: "",
  ...m,
});

const HOY = "2026-12-21";
let id = 0;
const nuevoId = () => `m${++id}`;
const vacia = { activos: [], movimientos: [] };

/** Una posición como la muestra la pantalla de Balanz: nominales, precio, valor actual, valor inicial y rendimiento. */
const pos = (p: Partial<PosicionLeida>): PosicionLeida => ({
  activo: "",
  ticker: "",
  tipo_activo: "cedear",
  moneda: "ARS",
  cantidad: "",
  precio_promedio: "",
  valor_inicial: "",
  precio_actual: "",
  valor_actual: "",
  ganancia: "",
  rendimiento_pct: "",
  duda: "",
  ...p,
});
const foto = (nombre: string, l: Partial<LecturaFoto>): FotoLeida => ({ nombre, lectura: { motivo: "", fecha_tenencia: "", posiciones: [], movimientos: [], ...l } });
const DESDE: Desde = { tipo: "fecha", fecha: "2026-06-01" };
const sinMep = () => null;
type Cartera = Parameters<typeof interpretarArchivos>[1];

/** Lo mismo que hace la pantalla: las capturas leídas, a la vista previa. */
function leer(fotos: FotoLeida[], { cartera = vacia as Cartera, desde = DESDE, hoy = HOY } = {}) {
  const { archivos, dudas } = archivosDeFotos(fotos, hoy, desde, sinMep);
  const r = interpretarArchivos(archivos, cartera, hoy, nuevoId);
  if (!r.ok) throw new Error(r.error);
  return ajustarFotos(r, dudas);
}
/** Lo que queda guardado si se suma todo lo que viene tildado. */
function guardar(r: ReturnType<typeof leer>, antes: Cartera = vacia): Cartera {
  const sacar = new Set(r.reemplazos.flatMap((x) => x.movimientos.map((m) => m.id)));
  const nuevos = r.filas.filter((f) => (f.estado === "lista" || f.estado === "aviso") && f.movimiento).map((f) => f.movimiento!);
  return { activos: [...antes.activos, ...r.activos.filter((a) => !antes.activos.some((x) => x.id === a.id))], movimientos: [...antes.movimientos.filter((m) => !sacar.has(m.id)), ...nuevos] };
}
const cuantos = (c: Cartera, ticker: string) =>
  c.movimientos
    .filter((m) => c.activos.find((a) => a.id === m.activoId)?.ticker === ticker)
    .reduce((s, m) => s + (m.tipo === "compra" ? 1 : m.tipo === "venta" ? -1 : 0) * Number(m.cantidad), 0);
const estados = (r: ReturnType<typeof leer>) => r.filas.map((f) => [f.archivo, f.n, f.estado]);

describe("fotos: de lo que lee la IA a filas de la planilla", () => {
  it("arma las filas con los títulos de la planilla y los números con coma decimal", () => {
    const { filas, dudas } = filasDeLectura([mov({ activo: "Apple", ticker: "aapl", cantidad: "10", precio: "18500.5", comision: "150" })]);
    expect(filas[0]).toEqual(COLUMNAS);
    expect(filas[1]).toEqual(["2026-12-15", "compra", "Apple", "AAPL", "cedear", "ARS", "10", "18500,5", "150", "", "", ""]);
    expect(dudas).toEqual([""]);
  });

  it("si solo se ve el total, calcula el precio (por cada 100 nominales en bonos) y lo marca para revisar", () => {
    const { filas, dudas } = filasDeLectura([
      mov({ ticker: "AAPL", cantidad: "4", monto_total: "74000" }),
      mov({ ticker: "AL30", tipo_activo: "bono", moneda: "USD", cantidad: "1000", monto_total: "625" }),
    ]);
    expect(filas[1]![7]).toBe("18500");
    expect(filas[2]![7]).toBe("62,5");
    expect(dudas[0]).toBe("Calculamos el precio con el total y la cantidad.");
  });

  it("en billeteras, dólares y cobros la cantidad es el monto y el precio va vacío", () => {
    const { filas } = filasDeLectura([
      mov({ tipo_movimiento: "deposito", tipo_activo: "billetera", activo: "Mercado Pago", monto_total: "500000" }),
      mov({ tipo_movimiento: "dividendo", ticker: "KO", cantidad: "1200.75", precio: "1" }),
    ]);
    expect(filas[1]!.slice(6, 8)).toEqual(["500000", ""]);
    expect(filas[2]!.slice(6, 8)).toEqual(["1200,75", ""]);
  });

  it("lo que no es un número limpio pasa igual: el lector de la planilla lo marca", () => {
    const { filas } = filasDeLectura([mov({ ticker: "AAPL", cantidad: "diez", precio: "" })]);
    expect(filas[1]![6]).toBe("diez");
  });

  it("toma hasta 50 movimientos por foto", () => {
    expect(filasDeLectura(Array.from({ length: 60 }, () => mov({ ticker: "AAPL", cantidad: "1", precio: "1" }))).filas).toHaveLength(51);
  });
});

describe("fotos: en la vista previa", () => {
  it("pasan por el mismo lector: listas, con error y para revisar, numeradas desde 1 en cada foto", () => {
    const a = [
      mov({ activo: "Apple", ticker: "AAPL", cantidad: "10", precio: "18500" }),
      mov({ fecha: "", ticker: "GGAL", tipo_activo: "accion", cantidad: "5", precio: "6000" }),
      mov({ ticker: "MSFT", cantidad: "2", precio: "21000", duda: "El precio se lee a medias." }),
    ];
    const b = [mov({ tipo_movimiento: "deposito", tipo_activo: "billetera", activo: "Mercado Pago", cantidad: "250000" })];
    const ajustado = leer([foto("Foto 1", { movimientos: a }), foto("Foto 2", { movimientos: b })]);
    const resumen = ajustado.filas.map((f) => [f.archivo, f.n, f.estado]);
    expect(resumen).toEqual([
      ["Foto 1", 1, "lista"],
      ["Foto 1", 2, "error"],
      ["Foto 1", 3, "aviso"],
      ["Foto 2", 1, "aviso"],
    ]);
    expect(ajustado.filas[1]!.motivos).toContain("Falta la fecha.");
    expect(ajustado.filas[2]!.motivos).toEqual(["Revisalo: El precio se lee a medias."]);
    expect(ajustado.filas[3]!.motivos).toEqual(["Sin TNA: no le sumamos intereses."]);
  });
});

describe("fotos: la tenencia (golden, a mano)", () => {
  const filas = (p: Partial<PosicionLeida>, desde: Desde = DESDE, mepEn: Parameters<typeof filasDePosiciones>[3] = sinMep) => filasDePosiciones([pos(p)], HOY, desde, mepEn);

  it("una compra por posición, por lo que se pagó y desde el día que dijo la persona", () => {
    // 114.003 ÷ 12 = 9.500,25 cada uno.
    const r = filas({ activo: "NVIDIA", ticker: "nvda", cantidad: "12", valor_inicial: "114003", precio_actual: "10000", valor_actual: "120000" });
    expect(r.filas[1]).toEqual(["2026-06-01", "compra", "NVIDIA", "NVDA", "cedear", "ARS", "12", "9500,25", "", "Tenencia de tu captura al 21/12/2026", "", ""]);
    expect(leerNotaTenencia(r.filas[1]![9])).toEqual({ origen: "tu captura", fecha: HOY });
    expect(r.sinFecha).toEqual([1]);
    expect(r.dudas.size).toBe(0);
  });

  it("si no se ve el valor inicial, lo que se pagó sale de los otros números de la pantalla", () => {
    const precio = (p: Partial<PosicionLeida>) => filas({ ticker: "NVDA", cantidad: "10", ...p }).filas[1]![7];
    expect(precio({ precio_promedio: "9500.5" })).toBe("9500,5");
    // Vale 120.000 y ganó 20.000: pagó 100.000. Con +20 %, también. Perdiendo 30.000, 150.000.
    expect(precio({ valor_actual: "120000", ganancia: "20000" })).toBe("10000");
    expect(precio({ valor_actual: "120000", rendimiento_pct: "20" })).toBe("10000");
    expect(precio({ valor_actual: "120000", ganancia: "-30000" })).toBe("15000");
  });

  it("no inventa lo que pagaste: si no se ve, la cuenta desde hoy al precio de hoy y lo dice", () => {
    const r = filas({ ticker: "NVDA", cantidad: "10", valor_actual: "120000" });
    expect(r.filas[1]!.slice(0, 8)).toEqual([HOY, "compra", "", "NVDA", "cedear", "ARS", "10", "12000"]);
    expect(r.dudas.get(1)).toContain("No se ve cuánto pagaste");
    expect(r.sinFecha).toEqual([]);
    expect(filas({ ticker: "NVDA", cantidad: "10" }).omitidas[0]!.motivo).toBe("No se ve ni cuánto pagaste ni cuánto vale hoy.");
    expect(filas({ ticker: "NVDA", valor_actual: "120000" }).omitidas[0]!.motivo).toBe("No se ve cuántos tenés.");
  });

  it("«no me acuerdo»: arranca hoy con el precio de hoy, no con lo que pagó", () => {
    const r = filas({ ticker: "NVDA", cantidad: "12", valor_inicial: "114003", valor_actual: "120000" }, { tipo: "hoy" });
    expect(r.filas[1]!.slice(0, 8)).toEqual([HOY, "compra", "", "NVDA", "cedear", "ARS", "12", "10000"]);
    // Sin el precio de hoy no se puede; la pregunta sigue, para que cambie la respuesta.
    const sin = filas({ ticker: "NVDA", cantidad: "12", valor_inicial: "114003" }, { tipo: "hoy" });
    expect(sin.filas).toHaveLength(1);
    expect(sin.omitidas[0]!.motivo).toContain("No se ve cuánto vale hoy");
    expect(sin.sinFecha).toEqual([1]);
  });

  it("los bonos van por cada 100 nominales; en pesos, pasados a dólares al MEP de esa fecha", () => {
    expect(filas({ ticker: "AL30", tipo_activo: "bono", moneda: "USD", cantidad: "1000", valor_inicial: "625" }).filas[1]!.slice(5, 8)).toEqual(["USD", "1000", "62,5"]);
    // $ 1.000.000 ÷ 1.600 = US$ 625 por 1.000 nominales: 62,5 cada 100.
    const r = filas({ ticker: "AL30", tipo_activo: "bono", cantidad: "1000", valor_inicial: "1000000" }, DESDE, (f) => (f === "2026-06-01" ? { valor: 1600, fecha: "2026-05-29" } : null));
    expect(r.filas[1]!.slice(5, 8)).toEqual(["USD", "1000", "62,5"]);
    expect(r.dudas.get(1)).toMatch(/Estaba en pesos.*MEP del 29\smay\s2026/);
    expect(filas({ ticker: "AL30", tipo_activo: "bono", cantidad: "1000", valor_inicial: "1000000" }).omitidas[0]!.motivo).toContain("no tenemos el dólar MEP");
  });

  it("dólares y billeteras son un saldo: van con la fecha de hoy. Los fondos y los CEDEARs en dólares no se suman, con el motivo", () => {
    expect(filas({ activo: "Dólares", tipo_activo: "dolares", moneda: "USD", cantidad: "350.5" }).filas[1]!.slice(0, 8)).toEqual([HOY, "deposito", "Dólares", "", "dolares", "USD", "350,5", ""]);
    expect(filas({ activo: "Mercado Pago", tipo_activo: "billetera", valor_actual: "80000" }).filas[1]!.slice(0, 8)).toEqual([HOY, "deposito", "Mercado Pago", "", "billetera", "ARS", "80000", ""]);
    expect(filas({ activo: "Cocos Ahorro", tipo_activo: "fci", cantidad: "10" }).omitidas[0]!.motivo).toContain("fondos comunes");
    expect(filas({ ticker: "NVDA", moneda: "USD", cantidad: "10", valor_inicial: "80" }).omitidas[0]!.motivo).toContain("pasá la pantalla de tu broker a pesos");
  });

  it("la pantalla de Balanz: solo el ticker, la ganancia en plata y en %, y sin errores de más", () => {
    // Números inventados, con las columnas de la pantalla real: Ticker, Nominales, Precio, V. Actual, V. Inicial, Rendimiento y % de R.
    const fila = (ticker: string, tipo_activo: PosicionLeida["tipo_activo"], cantidad: string, precio_actual: string, valor_actual: string, valor_inicial: string, ganancia: string, rendimiento_pct: string) =>
      pos({ ticker, tipo_activo, cantidad, precio_actual, valor_actual, valor_inicial, ganancia, rendimiento_pct });
    const posiciones = [
      fila("ASTS", "cedear", "20", "3372.5", "67450", "130000", "-62550", "-48.12"),
      // La IA la tomó por una acción argentina: la pantalla no dice el tipo.
      fila("TQQQ", "accion", "51", "3642.5", "185768", "200000", "-14232", "-7.12"),
      fila("GGAL", "cedear", "10", "5665", "56650", "50000", "6650", "13.3"),
    ];
    const r = leer([foto("Captura 1", { posiciones, fecha_tenencia: "15:34" })]);
    expect(r.filas.map((f) => [f.activo?.id, f.estado, Math.round(Number(f.cantidad) * Number(f.precio))])).toEqual([
      ["cedear:ASTS", "lista", 130000],
      ["cedear:TQQQ", "lista", 200000],
      ["accion:GGAL", "lista", 50000],
    ]);
    // La hora del precio no es una fecha: la tenencia es de hoy.
    expect(r.filas[0]!.movimiento!.nota).toBe("Tenencia de tu captura al 21/12/2026");
  });

  it("si los números de la fila no cierran entre sí, queda para revisar", () => {
    const duda = (p: Partial<PosicionLeida>) => filas({ ticker: "NVDA", cantidad: "12", valor_inicial: "114003", valor_actual: "120000", ...p }).dudas.get(1);
    expect(duda({ precio_actual: "10000", ganancia: "5997" })).toBeUndefined();
    // Leyó 12 donde decía 72, o confundió la ganancia.
    expect(duda({ precio_actual: "1666" })).toContain("no cierran");
    expect(duda({ ganancia: "25000" })).toContain("no cierran");
    // Un bono con el precio por nominal también cierra.
    expect(filas({ ticker: "AL30", tipo_activo: "bono", moneda: "USD", cantidad: "1000", precio_actual: "0.7", valor_actual: "700", valor_inicial: "625" }).dudas.get(1)).toBeUndefined();
  });
});

describe("fotos: la tenencia y los movimientos juntos, sin contar nada dos veces", () => {
  const NVDA = pos({ activo: "NVIDIA", ticker: "NVDA", cantidad: "12", valor_inicial: "114003" });
  const AAPL = pos({ activo: "Apple", ticker: "AAPL", cantidad: "10", valor_inicial: "185000" });
  const compra = (ticker: string, fecha: string, cantidad: string, precio = "9000") => mov({ ticker, fecha, cantidad, precio });

  it("carga todas las posiciones de varias capturas; las que se repiten porque se pisan van una vez", () => {
    const r = leer([foto("Captura 1", { posiciones: [NVDA, AAPL] }), foto("Captura 2", { posiciones: [AAPL, pos({ activo: "YPF", ticker: "YPFD", tipo_activo: "accion", cantidad: "2", valor_inicial: "82000" })] })]);
    const c = guardar(r);
    expect([cuantos(c, "NVDA"), cuantos(c, "AAPL"), cuantos(c, "YPFD")]).toEqual([12, 10, 2]);
    expect(r.filas.find((f) => f.archivo === "Captura 2" && f.n === 1)).toMatchObject({ estado: "omitida", motivos: ["Es la misma que en Captura 1."] });
    expect(r.filas.every((f) => f.tenencia)).toBe(true);
  });

  it("si están todas las compras y ventas de un activo, van esas, con su fecha, en vez de la posición", () => {
    const movimientos = [compra("NVDA", "2026-10-01", "5"), mov({ ticker: "NVDA", tipo_movimiento: "venta", fecha: "2026-10-15", cantidad: "2", precio: "9800" }), compra("NVDA", "2026-11-20", "9")];
    const r = leer([foto("Captura 1", { posiciones: [NVDA, AAPL] }), foto("Captura 2", { movimientos })]);
    expect(r.filas.find((f) => f.archivo === "Captura 1" && f.n === 1)).toMatchObject({ estado: "omitida", movimiento: null });
    const c = guardar(r);
    expect([cuantos(c, "NVDA"), cuantos(c, "AAPL")]).toEqual([12, 10]);
    expect(c.movimientos.filter((m) => m.activoId === "cedear:NVDA").map((m) => m.fecha)).toEqual(["2026-10-01", "2026-10-15", "2026-11-20"]);
  });

  it("si son muchos y falta alguno, queda la posición y los movimientos no se suman (se pueden tildar)", () => {
    const r = leer([foto("Captura 1", { posiciones: [NVDA] }), foto("Captura 2", { movimientos: [compra("NVDA", "2026-11-20", "9"), compra("GGAL", "2026-11-21", "3")] })]);
    const parcial = r.filas.find((f) => f.archivo === "Captura 2" && f.n === 1)!;
    expect(parcial.estado).toBe("repetida");
    expect(parcial.motivos[0]).toContain("Ya está contado en tu tenencia");
    const c = guardar(r);
    expect([cuantos(c, "NVDA"), cuantos(c, "GGAL")]).toEqual([12, 3]);
  });

  it("una captura con las dos cosas numera primero las posiciones; un cobro de antes no cuenta", () => {
    const cobro = (fecha: string) => mov({ tipo_movimiento: "dividendo", ticker: "NVDA", cantidad: "1200", fecha });
    const r = leer([foto("Captura 1", { posiciones: [NVDA], movimientos: [cobro("2026-05-10"), cobro("2026-09-10")] })]);
    expect(estados(r)).toEqual([
      ["Captura 1", 1, "lista"],
      ["Captura 1", 2, "repetida"],
      ["Captura 1", 3, "lista"],
    ]);
  });

  it("subir la tenencia de nuevo no duplica: compara con lo que ya hay", () => {
    const c = guardar(leer([foto("Captura 1", { posiciones: [NVDA, AAPL] })]));
    const otra = leer([foto("Captura 1", { posiciones: [NVDA, { ...AAPL, cantidad: "14", valor_inicial: "260000" }] })], { cartera: c, hoy: "2027-01-15" });
    expect(estados(otra).map((e) => e[2])).toEqual(["repetida", "repetida"]);
    expect(otra.filas[0]!.motivos).toEqual(["Ya está en tu cartera, con la misma cantidad."]);
    expect(otra.filas[1]!.motivos[0]).toContain("En tu cartera hay 10 AAPL y en la captura, 14");
    expect(guardar(otra, c).movimientos).toHaveLength(2);
  });

  it("con la tenencia ya guardada: lo nuevo se suma, lo de antes no, y con todas las compras se reemplaza", () => {
    const c = guardar(leer([foto("Captura 1", { posiciones: [NVDA] })]));
    const nuevo = leer([foto("Captura 1", { posiciones: [{ ...NVDA, cantidad: "13", valor_inicial: "125000" }], movimientos: [compra("NVDA", "2026-11-20", "9"), compra("NVDA", "2027-01-05", "1")] })], { cartera: c, hoy: "2027-01-15" });
    expect(estados(nuevo).map((e) => e[2])).toEqual(["repetida", "repetida", "lista"]);
    // Con la compra de enero, la cantidad de la captura nueva coincide.
    expect(nuevo.filas[0]!.motivos).toEqual(["Ya está en tu cartera, con la misma cantidad."]);
    expect(cuantos(guardar(nuevo, c), "NVDA")).toBe(13);

    const todas = leer([foto("Captura 1", { movimientos: [compra("NVDA", "2026-10-01", "3"), compra("NVDA", "2026-11-20", "9")] })], { cartera: c, hoy: "2027-01-15" });
    expect(todas.reemplazos).toHaveLength(1);
    const final = guardar(todas, c);
    expect(cuantos(final, "NVDA")).toBe(12);
    expect(final.movimientos).toHaveLength(2);
  });

  it("el mismo activo en dos brokers suma; y una venta de algo que no está avisa", () => {
    const r = leer([foto("Captura 1", { posiciones: [NVDA] }), foto("Captura 2", { posiciones: [{ ...NVDA, cantidad: "5", valor_inicial: "50000" }] })]);
    expect(cuantos(guardar(r), "NVDA")).toBe(17);
    const venta = leer([foto("Captura 1", { movimientos: [mov({ ticker: "GGAL", tipo_activo: "accion", tipo_movimiento: "venta", cantidad: "3", precio: "6000" })] })]);
    expect(venta.filas[0]!.motivos.join(" ")).toContain("subí también la captura de tu tenencia");
  });
});

describe("fotos: desde cuándo, según la primera compra de los movimientos", () => {
  const TITULOS = ["Descripcion", "Ticker", "Tipo de Instrumento", "Concertacion", "Cantidad", "Precio", "Liquidacion", "Moneda", "Importe"];
  const boleto = (n: number, ticker: string, fecha: string, cantidad: string, { venta = false, moneda = "Dólares" } = {}) => [`Boleto / ${n} / ${venta ? "VENTA" : "COMPRA"} / 1 / ${ticker} / U$S`, ticker, "Cedears", fecha, cantidad, "12", fecha, moneda, "-60"];
  const archivo = (...filas: string[][]) => [{ nombre: "movimientos.xlsx", filas: [TITULOS, ...filas] }];
  const AAPL = pos({ activo: "Apple", ticker: "AAPL", cantidad: "10", valor_inicial: "185000", valor_actual: "200000" });
  const conFoto = (desde: Desde = DESDE) => guardar(leer([foto("Captura 1", { posiciones: [AAPL] })], { desde }));
  const subir = (c: Cartera, filas: string[][]) => {
    const r = interpretarArchivos(archivo(...filas), c, HOY, nuevoId);
    if (!r.ok) throw new Error(r.error);
    return r;
  };

  it("lo comprado en dólares no se puede cargar en pesos, pero sí dice qué día fue la primera compra", () => {
    const c = conFoto();
    expect(c.movimientos[0]!.fecha).toBe("2026-06-01");
    const r = subir(c, [boleto(1, "AAPL", "2026-08-10", "6"), boleto(2, "AAPL", "2026-09-02", "4")]);
    expect(r.fechas).toMatchObject([{ ticker: "AAPL", antes: "2026-06-01", movimiento: { id: c.movimientos[0]!.id, fecha: "2026-08-10", cantidad: "10" } }]);
    expect(r.reemplazos).toEqual([]);
  });

  it("si vendió todo y volvió a comprar, cuenta desde que volvió", () => {
    const r = subir(conFoto(), [boleto(1, "AAPL", "2026-07-01", "3"), boleto(2, "AAPL", "2026-07-20", "3", { venta: true }), boleto(3, "AAPL", "2026-09-02", "10")]);
    expect(r.fechas.map((f) => f.movimiento.fecha)).toEqual(["2026-09-02"]);
  });

  it("si al archivo le faltan compras, la primera puede ser anterior: queda la fecha que puso la persona", () => {
    expect(subir(conFoto(), [boleto(1, "AAPL", "2026-08-10", "6")]).fechas).toEqual([]);
    expect(subir(conFoto(), [boleto(1, "MSFT", "2026-08-10", "6")]).fechas).toEqual([]);
  });

  it("«no me acuerdo» no se toca: va al precio de ese día, no a lo que pagó", () => {
    expect(subir(conFoto({ tipo: "hoy" }), [boleto(1, "AAPL", "2026-08-10", "10")]).fechas).toEqual([]);
  });

  it("con la foto y los movimientos juntos, la posición ya entra con ese día", () => {
    const { archivos } = archivosDeFotos([foto("Captura 1", { posiciones: [AAPL] })], HOY, DESDE, sinMep);
    const r = interpretarArchivos([...archivos, ...archivo(boleto(1, "AAPL", "2026-08-10", "10"))], vacia, HOY, nuevoId);
    if (!r.ok) throw new Error(r.error);
    expect(r.filas.find((f) => f.tenencia)).toMatchObject({ estado: "lista", fecha: "2026-08-10", motivos: ["Es el día de tu primera compra, según los movimientos."] });
  });

  it("al subir la foto, la primera compra de los movimientos ya cargados; lo de la foto o a mano no cuenta", () => {
    const m = (fecha: string, nota?: string, tipo = "compra") => ({ fecha, tipo, nota });
    expect(primeraCompraSubida([m("2026-05-04", "Balanz · boleto 2"), m("2026-03-27", "Balanz · boleto 1"), m("2026-03-01", "IOL · fila 3", "venta"), m("2025-12-31", "Tenencia de tu captura al 31/12/2026"), m("2026-01-10")])).toBe("2026-03-27");
    expect(primeraCompraSubida([m("2026-01-10"), m("2025-12-31", "Tenencia de tu captura al 31/12/2026")])).toBeNull();
  });
});

describe("fotos: el pedido a la IA", () => {
  it("las instrucciones llevan la fecha de hoy", () => {
    expect(instrucciones(HOY)).toContain("Hoy es 2026-12-21.");
  });

  it("la forma de la respuesta se puede mandar como salida estructurada y lee una respuesta de ejemplo", () => {
    const formato = zodOutputFormat(LecturaFoto);
    expect(formato.type).toBe("json_schema");
    const ejemplo = { motivo: "", fecha_tenencia: "", posiciones: [pos({ ticker: "NVDA", cantidad: "12", valor_inicial: "114003" })], movimientos: [mov({ ticker: "AAPL", cantidad: "1", precio: "18500" })] };
    expect(formato.parse(JSON.stringify(ejemplo))).toEqual(ejemplo);
    expect(LecturaFoto.safeParse({ ...ejemplo, movimientos: [{ ...ejemplo.movimientos[0], tipo_activo: "acciones" }] }).success).toBe(false);
  });

  it("solo acepta imágenes que son lo que dicen ser", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]).toString("base64");
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]).toString("base64");
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBPVP8 ", "latin1").toString("base64");
    expect(esImagen(jpeg, "image/jpeg")).toBe(true);
    expect(esImagen(png, "image/png")).toBe(true);
    expect(esImagen(webp, "image/webp")).toBe(true);
    expect(esImagen(png, "image/jpeg")).toBe(false);
    expect(esImagen("no es base64!!", "image/png")).toBe(false);
  });
});
