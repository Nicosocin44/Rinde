import { cantidadAl, divisionesConocidas } from "@/lib/activos/divisiones";
import type { Division } from "@/lib/calculos/activo";
import { d } from "@/lib/calculos/decimal";
import { sumarDias } from "@/lib/calculos/fechas";
import { COLUMNAS, fechaDe, numeroDe } from "../importar";
import type { ArchivoConvertido } from "./tipos";

/**
 * Los dos Excel que exporta Balanz, pasados a las filas de nuestra planilla (así la vista previa, los avisos y lo
 * repetido son los mismos que con la planilla). Lo que no se puede sumar queda como "omitida", con el motivo.
 *
 * - "Movimientos" (movimientos.xlsx): una fila por boleto, depósito, retiro o dividendo, de un período.
 * - "Mis Instrumentos" ([MisInstrumentos][…][AAAAMMDD]_[…].xlsx): lo que tenés hoy, con el precio promedio de compra.
 *
 * Formato leído de archivos reales de noviembre de 2026 (solo CEDEARs y acciones: el resto de los tipos todavía no se
 * lee, para no cargar mal un precio).
 */

const normal = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Los tipos de instrumento de Balanz que sabemos leer. */
const TIPOS: Record<string, "cedear" | "accion"> = { cedears: "cedear", cedear: "cedear", acciones: "accion", accion: "accion" };

/** "Pesos" → ARS; "Dólares", "Dólares C.V. 7000" (cable) → USD. */
const monedaDe = (texto: string): "ARS" | "USD" | null => (/^pesos/i.test(texto.trim()) ? "ARS" : /^d[oó]lares/i.test(texto.trim()) ? "USD" : null);

/** Un número para la planilla: con coma decimal y sin miles (así "1.125" no se lee como mil ciento veinticinco). */
const celdaNumero = (x: ReturnType<typeof d>) => x.toString().replace(".", ",");

const columnas = (encabezado: string[]) => {
  const indice = new Map(encabezado.map((c, i) => [normal(c), i]));
  return (fila: string[], nombre: string) => (fila[indice.get(normal(nombre)) ?? -1] ?? "").trim();
};

/** ¿Es un Excel de Balanz? Por los títulos de la primera fila. */
export function formatoBalanz(filas: string[][]): "movimientos" | "tenencia" | null {
  const titulos = new Set((filas[0] ?? []).map(normal));
  if (["descripcion", "ticker", "tipo de instrumento", "concertacion", "liquidacion", "importe"].every((t) => titulos.has(t))) return "movimientos";
  if (["ticker", "tipo de instrumento", "nominales", "precio promedio de compra", "dias promedio de tenencia"].every((t) => titulos.has(t))) return "tenencia";
  return null;
}

/** La fecha de la tenencia, del nombre del archivo ("…[20261125]_[223712hs].xlsx"). */
export function fechaDelNombre(nombre: string): string | null {
  const m = /\[(\d{4})(\d{2})(\d{2})\]/.exec(nombre);
  return m ? fechaDe(`${m[1]}-${m[2]}-${m[3]}`) : null;
}

/** De dónde salió una tenencia: el Excel "Mis Instrumentos" de Balanz o una captura de cualquier broker. */
export type OrigenTenencia = "Balanz" | "tu captura";

/** Nota de las compras que salen de una tenencia: de acá se sabe hasta qué fecha ya está contada. */
export const notaTenencia = (fecha: string, origen: OrigenTenencia = "Balanz") => `Tenencia de ${origen} al ${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

/** La fecha más reciente de una tenencia de Balanz ya importada (por la nota), o null. */
export function tenenciaImportadaHasta(notas: (string | undefined)[]): string | null {
  const fechas = notas.flatMap((n) => {
    const t = leerNotaTenencia(n);
    return t?.origen === "Balanz" ? [t.fecha] : [];
  });
  return fechas.sort().at(-1) ?? null;
}

/**
 * "Mis Instrumentos": una compra por instrumento, por los nominales, al precio promedio de compra y con fecha = el día
 * de la tenencia menos los días promedio de tenencia. Es una aproximación (Balanz no da cada compra), y así se aclara
 * en la nota. `fecha` es el día de la tenencia. Los activos de `completos` no van: sus compras y ventas reales vienen
 * del archivo de Movimientos (ver `tickersCompletos`).
 */
export function balanzTenencia(filas: string[][], fecha: string, completos: ReadonlySet<string> = new Set()): ArchivoConvertido {
  const col = columnas(filas[0] ?? []);
  const salida: ArchivoConvertido = { filas: [COLUMNAS], origen: [], omitidas: [] };
  filas.slice(1).forEach((f, k) => {
    const n = k + 2;
    const ticker = col(f, "ticker").toUpperCase();
    const texto = ticker || col(f, "descripcion");
    const tipoTexto = col(f, "tipo de instrumento");
    const tipo = TIPOS[normal(tipoTexto)];
    const nominales = numeroDe(col(f, "nominales"));
    if (!tipo) return salida.omitidas.push({ n, texto, fecha: null, motivo: `Todavía no sabemos leer ${tipoTexto || "este tipo de instrumento"} de Balanz: cargalo con la planilla.` });
    if (!nominales || d(nominales).lte(0)) return salida.omitidas.push({ n, texto, fecha: null, motivo: "No tiene nominales." });
    if (completos.has(ticker)) {
      return salida.omitidas.push({ n, texto, fecha: null, motivo: `Usamos cada compra y venta de ${ticker} del archivo de Movimientos, en vez de una sola compra al precio promedio.` });
    }
    const dias = Math.max(0, Math.round(Number(numeroDe(col(f, "dias promedio de tenencia")) ?? "0")));
    const compra = sumarDias(fecha, -dias);
    const moneda = monedaDe(col(f, "moneda")) ?? "ARS";
    const precio = numeroDe(col(f, "precio promedio de compra"));
    salida.filas.push([compra, "compra", col(f, "descripcion"), ticker, tipo, moneda, celdaNumero(d(nominales)), precio ? celdaNumero(d(precio)) : "", "", notaTenencia(fecha), "", ""]);
    salida.origen.push(n);
  });
  return salida;
}

/**
 * "Movimientos": las compras y ventas (boletos) de CEDEARs y acciones, con su comisión, y los dividendos en pesos. Lo
 * demás queda omitido, con el motivo:
 * - depósitos y retiros de la cuenta (la cartera suma lo que compraste, no el saldo en el broker);
 * - dividendos en dólares de CEDEARs (la cartera cuenta los CEDEARs en pesos) y los débitos en pesos que los acompañan;
 * - dividendos en acciones: los papeles que se reciben cuando se divide (ver `motivoDividendoEnAcciones`);
 * - lo que ya está contado en una tenencia importada (`tenenciaHasta`: movimientos hasta ese día), salvo los activos de
 *   `completos`, que se cargan con cada compra y venta en vez de la compra al precio promedio de la tenencia.
 */
export function balanzMovimientos(filas: string[][], tenenciaHasta: string | null, completos: ReadonlySet<string> = new Set()): ArchivoConvertido {
  const col = columnas(filas[0] ?? []);
  const salida: ArchivoConvertido = { filas: [COLUMNAS], origen: [], omitidas: [] };
  filas.slice(1).forEach((f, k) => {
    const n = k + 2;
    const descripcion = col(f, "descripcion");
    const partes = descripcion.split("/").map((p) => p.trim());
    const clase = normal(partes[0] ?? "");
    const ticker = (col(f, "ticker") || (clase.startsWith("dividendo") ? (partes[1] ?? "") : "")).toUpperCase();
    const fecha = fechaDe(col(f, "concertacion"));
    const moneda = monedaDe(col(f, "moneda"));
    const importe = numeroDe(col(f, "importe"));
    const texto = ticker || partes[0] || descripcion;
    const omitir = (motivo: string) => salida.omitidas.push({ n, texto, fecha, motivo });

    if (clase === "recibo de cobro" || clase === "comprobante de pago") {
      return omitir(`${clase === "recibo de cobro" ? "Plata que entró a" : "Plata que salió de"} tu cuenta de Balanz: la cartera suma lo que compraste con ella, no el saldo.`);
    }
    if (fecha && tenenciaHasta && fecha <= tenenciaHasta && !completos.has(ticker)) {
      return omitir(`Ya está contado en la tenencia de Balanz al ${tenenciaHasta.slice(8, 10)}/${tenenciaHasta.slice(5, 7)}.`);
    }
    if (clase === "dividendo en acciones") {
      return omitir(motivoDividendoEnAcciones(TIPOS[normal(col(f, "tipo de instrumento"))] ?? "cedear", ticker, fecha, numeroDe(col(f, "cantidad"))));
    }
    if (clase.startsWith("dividendo")) {
      if (moneda === "USD") return omitir(`Dividendo en dólares de ${ticker}: la cartera cuenta los CEDEARs en pesos, así que no lo sumamos.`);
      if (!importe || d(importe).lte(0)) return omitir(`Débito en pesos del dividendo de ${ticker} (gastos o retención): no se suma.`);
      salida.filas.push([fecha ?? col(f, "concertacion"), "dividendo", "", ticker, TIPOS[normal(col(f, "tipo de instrumento"))] ?? "cedear", "ARS", celdaNumero(d(importe)), "", "", `Balanz · ${descripcion}`, "", ""]);
      salida.origen.push(n);
      return;
    }
    if (clase !== "boleto") return omitir(`Todavía no sabemos leer este movimiento de Balanz (${partes[0] || "sin descripción"}).`);

    const operacion = normal(partes[2] ?? "");
    const tipoTexto = col(f, "tipo de instrumento");
    const tipo = TIPOS[normal(tipoTexto)];
    if (operacion !== "compra" && operacion !== "venta") return omitir(`Todavía no sabemos leer esta operación de Balanz (${partes[2] || "sin tipo"}).`);
    if (!tipo) return omitir(`Todavía no sabemos leer ${tipoTexto || "este tipo de instrumento"} de Balanz: cargalo con la planilla.`);
    const cantidad = numeroDe(col(f, "cantidad"));
    const precio = numeroDe(col(f, "precio"));
    if (!cantidad || !precio) return omitir("Le falta la cantidad o el precio.");
    const nominales = d(cantidad).abs();
    // El importe trae la comisión y los derechos: en la compra se paga más, en la venta se cobra menos.
    const bruto = nominales.mul(precio);
    const comision = importe ? (operacion === "compra" ? d(importe).abs().minus(bruto) : bruto.minus(d(importe).abs())) : d(0);
    const numeroBoleto = partes[1] ? ` ${partes[1]}` : "";
    salida.filas.push([
      fecha ?? col(f, "concertacion"),
      operacion,
      "",
      ticker,
      tipo,
      moneda ?? "",
      celdaNumero(nominales),
      celdaNumero(d(precio)),
      comision.gt(0) ? celdaNumero(comision.toDecimalPlaces(2)) : "",
      `Balanz · boleto${numeroBoleto}`,
      "",
      "",
    ]);
    salida.origen.push(n);
  });
  return salida;
}

/** Cuántos días puede haber entre la primera rueda con el precio nuevo y el día en que el broker acredita los papeles. */
const DIAS_ACREDITACION = 15;

/**
 * Balanz llama "dividendo en acciones" a los papeles que acredita cuando uno se divide: el 29/5/2026 cada SPY pasó a ser 3
 * y, con 4, llegaron 8 más. Eso ya está contado (`divisionesConocidas`). Si no conocemos la división, se dice.
 */
function motivoDividendoEnAcciones(tipo: string, ticker: string, fecha: string | null, cantidad: string | null): string {
  const division = fecha && divisionesConocidas(tipo, ticker).find((v) => v.fecha >= sumarDias(fecha, -DIAS_ACREDITACION) && v.fecha <= sumarDias(fecha, DIAS_ACREDITACION));
  if (division) return `${ticker} se dividió: ${division.viejas === 1 ? "cada uno pasó" : `cada ${division.viejas} pasaron`} a ser ${celdaNumero(d(division.nuevas))}. Ya lo contamos, no hace falta sumarlo.`;
  const cuantos = cantidad ? `${celdaNumero(d(cantidad).abs())} ` : "";
  return `Balanz te acreditó ${cuantos}${ticker} como dividendo en acciones. No los sumamos: compará la cantidad que ves acá con la de Balanz.`;
}

/** Lo que dice una tenencia de un activo: cuántos nominales había el día `fecha`, y en qué moneda. */
export type TenenciaActivo = { ticker: string; moneda: string; cantidad: string; fecha: string };

/** Una compra que vino de un archivo de movimientos: "Balanz · boleto 123", "IOL · fila 4". */
const deArchivo = (nota: string | undefined) => / · (boleto|fila)\b/.test(nota ?? "");

/** El día de la primera compra entre los movimientos que ya subió de un archivo, o null si no subió ninguno. */
export function primeraCompraSubida(movimientos: readonly { tipo: string; fecha: string; nota?: string }[]): string | null {
  return movimientos.filter((m) => m.tipo === "compra" && deArchivo(m.nota)).map((m) => m.fecha).sort()[0] ?? null;
}

/** De qué tenencia salió una compra (por su nota) y de qué día es, o null si es otra cosa. */
export function leerNotaTenencia(nota: string | undefined): { origen: OrigenTenencia; fecha: string } | null {
  const m = /^Tenencia de (Balanz|tu captura) al (\d{2}\/\d{2}\/\d{4})/.exec(nota ?? "");
  const fecha = m ? fechaDe(m[2]!) : null;
  return m && fecha ? { origen: m[1] as OrigenTenencia, fecha } : null;
}

/**
 * Los activos de una tenencia que se pueden cargar con cada compra y venta en vez de una sola compra al precio promedio:
 * en `movimientos` (filas de nuestra planilla, como las deja `balanzMovimientos`) están todas. Hasta el día de la
 * tenencia, las compras menos las ventas suman justo sus nominales, todas en la misma moneda, y nunca se vende más de lo
 * comprado. Si falta alguna (el archivo no arranca desde la primera compra, se compró en dólares), el activo no entra y
 * queda el promedio, como antes. Un boleto repetido en dos archivos se cuenta una vez.
 *
 * Si el papel se dividió en el medio, cada boleto se pasa a las cantidades del día de la tenencia: 10 YPF de marzo son las
 * 100 de una tenencia de agosto. Ahí puede faltar menos de una: la fracción se paga en plata.
 */
export function tickersCompletos(tenencias: TenenciaActivo[], movimientos: string[][]): Set<string> {
  const completos = new Set<string>();
  for (const { t, propios, divisiones } of conSusBoletos(tenencias, movimientos)) {
    if (propios.some((f) => f[5] !== t.moneda)) continue;
    const justa = recorrer(propios, [], t.fecha)?.cantidad.eq(t.cantidad);
    if (justa || (divisiones.length > 0 && recorrer(propios, divisiones, t.fecha)?.cantidad.minus(t.cantidad).abs().lt(1))) completos.add(t.ticker);
  }
  return completos;
}

/**
 * El día de la primera compra de lo que hay en una tenencia, según `movimientos`: una foto no lo dice. Sirve cuando no se
 * puede cargar cada compra (por ejemplo, porque fueron en dólares y la cartera va en pesos). Si después de vender todo se
 * volvió a comprar, cuenta desde ahí. Si a los movimientos les faltan compras, la primera puede ser anterior: no se sabe,
 * y el activo no entra.
 */
export function primerasCompras(tenencias: TenenciaActivo[], movimientos: string[][]): Map<string, string> {
  const primeras = new Map<string, string>();
  for (const { t, propios, divisiones } of conSusBoletos(tenencias, movimientos)) {
    const justo = recorrer(propios, [], t.fecha);
    const dividido = divisiones.length ? recorrer(propios, divisiones, t.fecha) : null;
    const alcanza = justo?.cantidad.gte(t.cantidad) ? justo : dividido?.cantidad.plus(1).gt(t.cantidad) ? dividido : null;
    if (alcanza?.desde) primeras.set(t.ticker, alcanza.desde);
  }
  return primeras;
}

/** La última tenencia de cada activo con sus compras y ventas hasta ese día, en orden, y las divisiones que hubo en el medio. */
function conSusBoletos(tenencias: TenenciaActivo[], movimientos: string[][]): { t: TenenciaActivo; propios: string[][]; divisiones: Division[] }[] {
  const ultima = new Map<string, TenenciaActivo>();
  for (const t of tenencias) {
    const previa = ultima.get(t.ticker);
    if (!previa || t.fecha > previa.fecha) ultima.set(t.ticker, t);
  }
  const vistos = new Set<string>();
  // [fecha, tipo_movimiento, activo, ticker, tipo_activo, moneda, cantidad, precio, comision, nota, …]
  const boletos = movimientos.filter((f) => {
    if (f[1] !== "compra" && f[1] !== "venta") return false;
    const clave = [f[0], f[1], f[3], f[6], f[7], f[9]].join("|");
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
  return [...ultima.values()].flatMap((t) => {
    const propios = boletos
      .filter((f) => f[3] === t.ticker && (f[0] ?? "") <= t.fecha)
      .sort((x, y) => x[0]!.localeCompare(y[0]!) || Number(x[1] === "venta") - Number(y[1] === "venta"));
    if (!propios.length) return [];
    const divisiones = divisionesConocidas(propios[0]![4] ?? "", t.ticker).filter((v) => v.fecha > propios[0]![0]! && v.fecha <= t.fecha);
    return [{ t, propios, divisiones }];
  });
}

/** Compras menos ventas, y desde cuándo se tiene lo que quedó. Null si en algún momento se vendió más de lo comprado. */
function recorrer(propios: string[][], divisiones: Division[], hasta: string): { cantidad: ReturnType<typeof d>; desde: string | null } | null {
  let cantidad = d(0);
  let desde: string | null = null;
  for (const f of propios) {
    const q = cantidadAl(numeroDe(f[6] ?? "") ?? "0", divisiones, f[0]!, hasta);
    if (f[1] === "compra") {
      if (cantidad.isZero()) desde = f[0]!;
      cantidad = cantidad.plus(q);
    } else cantidad = cantidad.minus(q);
    if (cantidad.lt(0)) return null;
  }
  return { cantidad, desde };
}
