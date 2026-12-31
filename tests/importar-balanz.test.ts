import { describe, expect, it } from "vitest";
import { balanzMovimientos, balanzTenencia, fechaDelNombre, formatoBalanz, notaTenencia, tenenciaImportadaHasta, tickersCompletos } from "@/lib/cartera/brokers/balanz";
import { detectarFormato, interpretarArchivos } from "@/lib/cartera/brokers";
import { COLUMNAS } from "@/lib/cartera/importar";

/**
 * Archivos de Balanz inventados, con el formato de los reales (noviembre de 2026): las celdas como las deja
 * `filasDeExcel` (fechas AAAA-MM-DD, números con coma decimal). Los montos no son de nadie.
 */

const MOVIMIENTOS = [
  ["Descripcion", "Ticker", "Tipo de Instrumento", "Concertacion", "Cantidad", "Precio", "Liquidacion", "Moneda", "Importe"],
  ["Boleto / 10000001 / COMPRA / 1 / NVDA / $", "NVDA", "Cedears", "2026-11-20", "1", "10000", "2026-11-21", "Pesos", "-10067"],
  ["Boleto / 10000002 / VENTA / 1 / BRKB / $", "BRKB", "Cedears", "2026-11-20", "-2", "20000", "2026-11-21", "Pesos", "39732"],
  ["Comprobante de Pago / 20000001", "", "", "2026-11-18", "0", "-1", "2026-11-18", "Pesos", "-50000"],
  ["Recibo de Cobro / 30000001", "", "", "2026-11-10", "0", "-1", "2026-11-10", "Dólares", "200"],
  ["Dividendo en efectivo / SPY", "SPY", "Cedears", "2026-11-02", "0", "-1", "2026-11-02", "Dólares C.V. 7000", "1,25"],
  ["Dividendo en efectivo / SPY", "SPY", "Cedears", "2026-11-02", "0", "-1", "2026-11-02", "Pesos", "-310,5"],
  ["Boleto / 10000003 / COMPRA / 1 / GOOGL / $", "GOOGL", "Cedears", "2026-09-15", "3", "8500,5", "2026-09-16", "Pesos", "-25672,21"],
  ["Boleto / 10000004 / COMPRA / 1 / AL30 / $", "AL30", "Bonos", "2026-09-15", "100", "84000", "2026-09-16", "Pesos", "-84100"],
  ["Boleto / 10000005 / COMPRA / 1 / YPFD / $", "YPFD", "Acciones", "2026-09-10", "2", "41000", "2026-09-11", "Pesos", "-82549,4"],
];

const TENENCIA = [
  ["Ticker", "Tipo de Instrumento", "Descripcion", "Nominales", "Garantías", "Precio", "Fecha", "Porcentaje de tenencia", "Precio promedio de compra", "Valor actual", "Valor inicial", "Rendimiento", "Variación (%)", "Porcentaje de rendimiento", "Días promedio de tenencia", "TNA", "Moneda"],
  ["NVDA", "Cedears", "CEDEAR NVIDIA CORPORATION", "12", "0", "11000", "17:00", "0,6", "9500,25", "132000", "114003", "17997", "+500.00 (4.76%)", "0,158", "30,4", "35.00%", "Pesos"],
  ["YPFD", "Acciones", "YPF S.A. ESCRIT. \"D\" 1 VOTO", "2", "0", "45000", "17:00", "0,4", "41000", "90000", "82000", "8000", "+1000.00 (2.27%)", "0,098", "77", "20.00%", "Pesos"],
  ["AL30", "Bonos", "BONAR 2030", "100", "0", "85000", "17:00", "0", "84000", "85000", "84000", "1000", "+0.00 (0.00%)", "0,01", "73", "5.00%", "Pesos"],
];

const NOMBRE_TENENCIA = "[MisInstrumentos][com1][cuo1][PRUEBA][20261125]_[223712hs].xlsx";
const vacia = { activos: [], movimientos: [] };
const hoy = "2026-11-27";
const ids = () => {
  let i = 0;
  return () => `id-${++i}`;
};

describe("formato de Balanz", () => {
  it("se reconoce por los títulos", () => {
    expect(formatoBalanz(MOVIMIENTOS)).toBe("movimientos");
    expect(formatoBalanz(TENENCIA)).toBe("tenencia");
    expect(formatoBalanz([COLUMNAS])).toBeNull();
    expect(detectarFormato(MOVIMIENTOS)).toBe("balanz-movimientos");
    expect(detectarFormato([COLUMNAS])).toBe("planilla");
  });

  it("la fecha de la tenencia sale del nombre del archivo", () => {
    expect(fechaDelNombre(NOMBRE_TENENCIA)).toBe("2026-11-25");
    expect(fechaDelNombre("movimientos (3).xlsx")).toBeNull();
    expect(tenenciaImportadaHasta([undefined, "otra cosa", notaTenencia("2026-11-25"), notaTenencia("2026-10-01")])).toBe("2026-11-25");
  });
});

describe("Movimientos de Balanz", () => {
  const r = balanzMovimientos(MOVIMIENTOS, null);

  it("compras y ventas de CEDEARs y acciones, con la comisión que sale del importe", () => {
    // [fecha, tipo_movimiento, activo, ticker, tipo_activo, moneda, cantidad, precio, comision, nota, tna, vencimiento]
    expect(r.filas[0]).toEqual(COLUMNAS);
    expect(r.filas[1]).toEqual(["2026-11-20", "compra", "", "NVDA", "cedear", "ARS", "1", "10000", "67", "Balanz · boleto 10000001", "", ""]);
    // La venta viene con cantidad negativa y el importe neto: 2 × 20.000 − 39.732 = 268 de comisión.
    expect(r.filas[2]).toEqual(["2026-11-20", "venta", "", "BRKB", "cedear", "ARS", "2", "20000", "268", "Balanz · boleto 10000002", "", ""]);
    // Decimales con coma, para que "8500,5" no se lea como miles.
    expect(r.filas[3]).toEqual(["2026-09-15", "compra", "", "GOOGL", "cedear", "ARS", "3", "8500,5", "170,71", "Balanz · boleto 10000003", "", ""]);
    expect(r.filas[4]![4]).toBe("accion");
    // Cada fila convertida sabe de qué fila del Excel salió.
    expect(r.origen).toEqual([2, 3, 8, 10]);
  });

  it("lo que no se suma queda omitido, con el motivo", () => {
    const motivo = (n: number) => r.omitidas.find((o) => o.n === n)?.motivo;
    expect(motivo(4)).toMatch(/salió de tu cuenta de Balanz/);
    expect(motivo(5)).toMatch(/entró a tu cuenta de Balanz/);
    expect(motivo(6)).toMatch(/Dividendo en dólares de SPY/);
    expect(motivo(7)).toMatch(/Débito en pesos del dividendo de SPY/);
    expect(motivo(9)).toMatch(/Todavía no sabemos leer Bonos de Balanz/);
    expect(r.omitidas).toHaveLength(5);
  });

  it("los papeles que se acreditan al dividirse no son un débito: dice que ya está contado o, si no conocemos la división, que lo compare", () => {
    const acreditado = (ticker: string, fecha: string, cantidad: string) =>
      balanzMovimientos([MOVIMIENTOS[0]!, [`Dividendo en acciones / ${ticker}`, ticker, "Cedears", fecha, cantidad, "-1", fecha, "", "0"]], null);
    const conocida = acreditado("SPY", "2026-06-01", "8");
    expect(conocida.filas).toHaveLength(1);
    expect(conocida.omitidas[0]!.motivo).toBe("SPY se dividió: cada uno pasó a ser 3. Ya lo contamos, no hace falta sumarlo.");
    expect(acreditado("SPY", "2026-09-01", "2").omitidas[0]!.motivo).toBe("Balanz te acreditó 2 SPY como dividendo en acciones. No los sumamos: compará la cantidad que ves acá con la de Balanz.");
  });

  it("con una tenencia importada al 25/11, lo de hasta ese día ya está contado", () => {
    const conTenencia = balanzMovimientos(MOVIMIENTOS, "2026-11-25");
    expect(conTenencia.filas).toHaveLength(1);
    expect(conTenencia.omitidas.filter((o) => /Ya está contado en la tenencia/.test(o.motivo)).map((o) => o.n)).toEqual([2, 3, 6, 7, 8, 9, 10]);
  });
});

describe("Mis Instrumentos de Balanz", () => {
  it("una compra por instrumento, al precio promedio, con la fecha = tenencia − días promedio", () => {
    const r = balanzTenencia(TENENCIA, "2026-11-25");
    expect(r.filas[1]).toEqual(["2026-10-26", "compra", "CEDEAR NVIDIA CORPORATION", "NVDA", "cedear", "ARS", "12", "9500,25", "", "Tenencia de Balanz al 25/11/2026", "", ""]);
    expect(r.filas[2]!.slice(0, 8)).toEqual(["2026-09-09", "compra", 'YPF S.A. ESCRIT. "D" 1 VOTO', "YPFD", "accion", "ARS", "2", "41000"]);
    expect(r.omitidas).toEqual([{ n: 4, texto: "AL30", fecha: null, motivo: "Todavía no sabemos leer Bonos de Balanz: cargalo con la planilla." }]);
  });
});

describe("importar archivos de Balanz", () => {
  it("la tenencia y los movimientos juntos: la tenencia va primero, los movimientos ya contados se omiten y un activo con todas sus compras en el archivo va con cada una", () => {
    const r = interpretarArchivos(
      [
        { nombre: "movimientos (3).xlsx", filas: MOVIMIENTOS },
        { nombre: NOMBRE_TENENCIA, filas: TENENCIA },
      ],
      vacia,
      hoy,
      ids(),
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.formatos.map((f) => f.formato)).toEqual(["balanz-movimientos", "balanz-tenencia"]);
    const tenencia = r.filas.filter((f) => f.archivo === NOMBRE_TENENCIA);
    expect(tenencia.map((f) => f.n)).toEqual([2, 3, 4]);
    // NVDA se suma al precio promedio (lista, o aviso si no está en nuestra lista de activos): en el archivo hay 1 de sus 12.
    const nvda = tenencia.find((f) => f.n === 2)!;
    expect(nvda.estado === "lista" || nvda.estado === "aviso").toBe(true);
    expect(nvda.movimiento).toMatchObject({ tipo: "compra", cantidad: "12", precio: "9500.25", nota: "Tenencia de Balanz al 25/11/2026" });
    // YPFD tiene sus 2 compradas en el archivo: va la compra real y la de la tenencia se omite. El bono, omitido.
    expect(tenencia.find((f) => f.n === 3)).toMatchObject({ estado: "omitida", motivos: [expect.stringMatching(/Usamos cada compra y venta de YPFD/)] });
    expect(tenencia.find((f) => f.n === 4)!.estado).toBe("omitida");
    const movimientos = r.filas.filter((f) => f.archivo === "movimientos (3).xlsx");
    expect(movimientos.filter((f) => f.estado !== "omitida").map((f) => f.n)).toEqual([10]);
    expect(movimientos.find((f) => f.n === 10)?.movimiento).toMatchObject({ fecha: "2026-09-10", tipo: "compra", cantidad: "2", precio: "41000", nota: "Balanz · boleto 10000005" });
    expect(r.activos.map((a) => a.ticker).sort()).toEqual(["NVDA", "YPFD"]);
    // Nada guardado que reemplazar.
    expect(r.reemplazos).toEqual([]);
  });

  it("los movimientos solos: compras, ventas y comisión, con el número de fila del Excel", () => {
    const r = interpretarArchivos([{ nombre: "movimientos.xlsx", filas: MOVIMIENTOS }], vacia, hoy, ids());
    if (!r.ok) throw new Error(r.error);
    const nvda = r.filas.find((f) => f.n === 2)!;
    expect(nvda.estado === "lista" || nvda.estado === "aviso").toBe(true);
    expect(nvda.movimiento).toMatchObject({ fecha: "2026-11-20", tipo: "compra", cantidad: "1", precio: "10000", comision: "67", nota: "Balanz · boleto 10000001" });
    const brkb = r.filas.find((f) => f.n === 3)!;
    expect(brkb.movimiento).toMatchObject({ tipo: "venta", cantidad: "2", comision: "268" });
    // BRKB se vende sin haberse comprado antes en la cartera ni en el archivo: se marca para revisar.
    expect(brkb.estado).toBe("aviso");
    expect(brkb.motivos.join(" ")).toMatch(/Vendés más BRKB de lo que hay en tu cartera/);
    expect(r.filas.map((f) => f.n)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("subir dos veces el mismo archivo marca todo como repetido", () => {
    const primera = interpretarArchivos([{ nombre: "movimientos.xlsx", filas: MOVIMIENTOS }], vacia, hoy, ids());
    if (!primera.ok) throw new Error(primera.error);
    const cartera = { activos: primera.activos, movimientos: primera.filas.filter((f) => f.movimiento).map((f) => f.movimiento!) };
    const segunda = interpretarArchivos([{ nombre: "movimientos.xlsx", filas: MOVIMIENTOS }], cartera, hoy, ids());
    if (!segunda.ok) throw new Error(segunda.error);
    expect(segunda.filas.filter((f) => f.estado !== "omitida").every((f) => f.estado === "repetida")).toBe(true);
  });

  it("con una tenencia ya importada, los movimientos de hasta ese día se omiten (salvo los de un activo completo); y una tenencia avisa si el activo ya tiene movimientos", () => {
    const tenencia = interpretarArchivos([{ nombre: NOMBRE_TENENCIA, filas: TENENCIA }], vacia, hoy, ids());
    if (!tenencia.ok) throw new Error(tenencia.error);
    const cartera = { activos: tenencia.activos, movimientos: tenencia.filas.filter((f) => f.movimiento).map((f) => f.movimiento!) };

    const movimientos = interpretarArchivos([{ nombre: "movimientos.xlsx", filas: MOVIMIENTOS }], cartera, hoy, ids());
    if (!movimientos.ok) throw new Error(movimientos.error);
    // Solo entra la compra de YPFD (sus 2, todas en el archivo), que reemplaza la de la tenencia guardada.
    expect(movimientos.filas.filter((f) => f.estado !== "omitida").map((f) => f.n)).toEqual([10]);
    const ypfd = cartera.movimientos.find((m) => m.nota === "Tenencia de Balanz al 25/11/2026" && m.cantidad === "2")!;
    expect(movimientos.reemplazos).toEqual([{ ticker: "YPFD", movimientos: [ypfd], filas: [{ archivo: "movimientos.xlsx", n: 10 }] }]);

    const otraVez = interpretarArchivos([{ nombre: NOMBRE_TENENCIA.replace("20261125", "20261127"), filas: TENENCIA }], cartera, hoy, ids());
    if (!otraVez.ok) throw new Error(otraVez.error);
    expect(otraVez.filas.find((f) => f.n === 2)?.motivos.join(" ")).toMatch(/Ya tenés movimientos de NVDA en tu cartera/);
  });
});

describe("cada compra en vez del precio promedio", () => {
  // NVDA: 12 en la tenencia del 25/11. En el archivo: 5 el 01/10, 2 vendidas el 15/10, 9 el 20/11 (= 12) y 1 el 26/11.
  const fila = (boleto: string, operacion: "COMPRA" | "VENTA", fecha: string, cantidad: string, precio: string, moneda = "Pesos") => [
    `Boleto / ${boleto} / ${operacion} / 1 / NVDA / $`,
    "NVDA",
    "Cedears",
    fecha,
    operacion === "VENTA" ? `-${cantidad}` : cantidad,
    precio,
    fecha,
    moneda,
    operacion === "VENTA" ? "1" : "-1",
  ];
  const NVDA = [
    MOVIMIENTOS[0]!,
    fila("40000001", "COMPRA", "2026-10-01", "5", "9000"),
    fila("40000002", "VENTA", "2026-10-15", "2", "9800"),
    fila("40000003", "COMPRA", "2026-11-20", "9", "10000"),
    fila("40000004", "COMPRA", "2026-11-26", "1", "11000"),
  ];
  const boletos = (filas: string[][]) => balanzMovimientos(filas, null).filas.slice(1);
  const tenencia = { ticker: "NVDA", moneda: "ARS", cantidad: "12", fecha: "2026-11-25" };

  it("un activo está completo si sus compras menos sus ventas hasta la tenencia dan justo sus nominales", () => {
    expect(tickersCompletos([tenencia], boletos(NVDA))).toEqual(new Set(["NVDA"]));
    // Falta la primera compra: 9 − 2 no da 12.
    expect(tickersCompletos([tenencia], boletos([NVDA[0]!, NVDA[2]!, NVDA[3]!]))).toEqual(new Set());
    // Una venta antes de tener lo vendido (lo compró antes del archivo): no.
    expect(tickersCompletos([{ ...tenencia, cantidad: "7" }], boletos([NVDA[0]!, NVDA[2]!, NVDA[3]!]))).toEqual(new Set());
    // Una compra en dólares: no (la tenencia es en pesos).
    expect(tickersCompletos([tenencia], boletos([...NVDA.slice(0, 3), fila("40000003", "COMPRA", "2026-11-20", "9", "8", "Dólares")]))).toEqual(new Set());
    // El mismo boleto en dos archivos se cuenta una vez.
    expect(tickersCompletos([tenencia], [...boletos(NVDA), ...boletos(NVDA)])).toEqual(new Set(["NVDA"]));
    // Lo de después de la tenencia no cuenta: con la tenencia del 26/11 (13) también está completo.
    expect(tickersCompletos([{ ...tenencia, cantidad: "13", fecha: "2026-11-26" }], boletos(NVDA))).toEqual(new Set(["NVDA"]));
  });

  it("con la tenencia ya guardada, el archivo de Movimientos la reemplaza por cada compra y venta", () => {
    const guardada = interpretarArchivos([{ nombre: NOMBRE_TENENCIA, filas: TENENCIA }], vacia, hoy, ids());
    if (!guardada.ok) throw new Error(guardada.error);
    const cartera = { activos: guardada.activos, movimientos: guardada.filas.filter((f) => f.movimiento).map((f) => f.movimiento!) };
    const promedio = cartera.movimientos.find((m) => m.cantidad === "12")!;

    const r = interpretarArchivos([{ nombre: "movimientos.xlsx", filas: NVDA }], cartera, hoy, ids());
    if (!r.ok) throw new Error(r.error);
    // Las cuatro entran (la venta no avisa: la compra al promedio ya no cuenta) y la del promedio se borra al guardar.
    expect(r.filas.map((f) => [f.n, f.estado === "lista" || f.estado === "aviso", f.movimiento?.tipo])).toEqual([
      [2, true, "compra"],
      [3, true, "venta"],
      [4, true, "compra"],
      [5, true, "compra"],
    ]);
    expect(r.filas.find((f) => f.n === 3)!.motivos.join(" ")).not.toMatch(/Vendés más/);
    expect(r.reemplazos).toEqual([
      {
        ticker: "NVDA",
        movimientos: [promedio],
        filas: [
          { archivo: "movimientos.xlsx", n: 2 },
          { archivo: "movimientos.xlsx", n: 3 },
          { archivo: "movimientos.xlsx", n: 4 },
        ],
      },
    ]);
  });

  it("si el archivo no tiene todas las compras, queda el precio promedio como antes", () => {
    const guardada = interpretarArchivos([{ nombre: NOMBRE_TENENCIA, filas: TENENCIA }], vacia, hoy, ids());
    if (!guardada.ok) throw new Error(guardada.error);
    const cartera = { activos: guardada.activos, movimientos: guardada.filas.filter((f) => f.movimiento).map((f) => f.movimiento!) };
    const r = interpretarArchivos([{ nombre: "movimientos.xlsx", filas: [NVDA[0]!, NVDA[3]!, NVDA[4]!] }], cartera, hoy, ids());
    if (!r.ok) throw new Error(r.error);
    expect(r.reemplazos).toEqual([]);
    expect(r.filas.find((f) => f.n === 2)?.estado).toBe("omitida");
    expect(r.filas.find((f) => f.n === 3)?.estado).not.toBe("omitida");
  });
});
