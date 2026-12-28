import { d } from "@/lib/calculos/decimal";
import { notaTenencia } from "@/lib/cartera/brokers/balanz";
import type { ArchivoLeido } from "@/lib/cartera/brokers";
import type { Omitida } from "@/lib/cartera/brokers/tipos";
import { COLUMNAS, fechaDe } from "@/lib/cartera/importar";
import { fechaCorta, pesos } from "@/lib/format";
import { filasDeLectura, tipoSeguro, type LecturaFoto, type PosicionLeida } from "./lectura";
import { FOTOS } from "./reglas";

/**
 * Las posiciones que la IA lee de una captura de tenencia, como filas de nuestra planilla: una compra por posición, por
 * lo que se pagó. La captura dice cuánto se pagó pero no cuándo: eso lo dice la persona, no se supone. Puro, sin red.
 */

/** "fecha": las tiene más o menos desde ese día, con lo que pagó. "hoy": no se acuerda; se cuentan desde hoy, al precio de hoy. */
export type Desde = { tipo: "fecha"; fecha: string } | { tipo: "hoy" };

/** El dólar MEP de una fecha y el día de ese dato, o null si no lo tenemos. */
export type MepEn = (fecha: string) => { valor: number; fecha: string } | null;

type Dec = ReturnType<typeof d>;

const POR_CIEN: readonly string[] = ["bono", "lecap", "on"];
const CUENTAS: readonly string[] = ["billetera", "plazo_fijo", "dolares"];
/** La cartera los lleva en dólares; el resto, en pesos. */
const EN_DOLARES: readonly string[] = ["bono", "on", "cripto"];
/** La pantalla lo muestra en pesos y la cartera lo lleva en dólares: hay que pasarlo con el MEP. */
export const vaEnDolares = (p: Pick<PosicionLeida, "tipo_activo" | "moneda">) => EN_DOLARES.includes(p.tipo_activo) && p.moneda === "ARS";
/** Cuánto pueden diferir dos números de la misma captura por el redondeo. */
const TOLERANCIA = 0.02;

const num = (t: string): Dec | null => (/^-?\d+(\.\d+)?$/.test(t.trim()) ? d(t.trim()) : null);
const positivo = (t: string): Dec | null => {
  const n = num(t);
  return n && n.gt(0) ? n : null;
};
const celda = (x: Dec) => x.toString().replace(".", ",");
const lejos = (a: Dec, b: Dec) => a.minus(b).abs().gt(b.abs().mul(TOLERANCIA));

/** Lo que se pagó por toda la posición. Primero el total que muestra la pantalla; si no está, sale de los otros números. */
function pagado(p: PosicionLeida, cantidad: Dec, divisor: number): Dec | null {
  const inicial = positivo(p.valor_inicial);
  if (inicial) return inicial;
  const promedio = positivo(p.precio_promedio);
  if (promedio) return promedio.mul(cantidad).div(divisor);
  const actual = positivo(p.valor_actual);
  if (!actual) return null;
  const ganancia = num(p.ganancia);
  if (ganancia && actual.minus(ganancia).gt(0)) return actual.minus(ganancia);
  const pct = num(p.rendimiento_pct);
  if (pct && pct.gt(-100)) return actual.div(d(1).plus(pct.div(100)));
  return null;
}

function valeHoy(p: PosicionLeida, cantidad: Dec, divisor: number): Dec | null {
  return positivo(p.valor_actual) ?? positivo(p.precio_actual)?.mul(cantidad).div(divisor) ?? null;
}

/** Los números de una fila se controlan entre sí: si la IA leyó mal uno, no cierran. */
function noCierra(p: PosicionLeida, cantidad: Dec, divisor: number): boolean {
  const actual = positivo(p.valor_actual);
  if (!actual) return false;
  const precio = positivo(p.precio_actual);
  // En bonos, algunas pantallas muestran el precio por nominal y otras por cada 100.
  if (precio && lejos(precio.mul(cantidad), actual) && lejos(precio.mul(cantidad).div(divisor), actual)) return true;
  const inicial = positivo(p.valor_inicial);
  const ganancia = num(p.ganancia);
  return Boolean(inicial && ganancia && actual.minus(inicial).minus(ganancia).abs().gt(inicial.mul(TOLERANCIA)));
}

export type FilasTenencia = {
  filas: string[][];
  /** El número de posición (desde 1) de cada fila. */
  numeros: number[];
  /** Lo que hay que revisar de cada posición, por su número. */
  dudas: Map<number, string>;
  omitidas: Omitida[];
  /** Las posiciones que necesitan que la persona diga desde cuándo las tiene: se ve lo que pagó, pero no cuándo. */
  sinFecha: number[];
};

/** `fecha`: el día de la captura. */
export function filasDePosiciones(posiciones: readonly PosicionLeida[], fecha: string, desde: Desde, mepEn: MepEn): FilasTenencia {
  const r: FilasTenencia = { filas: [[...COLUMNAS]], numeros: [], dudas: new Map(), omitidas: [], sinFecha: [] };
  const nota = notaTenencia(fecha, "tu captura");

  posiciones.slice(0, FOTOS.posicionesPorFoto).forEach((leida, k) => {
    const p = { ...leida, tipo_activo: tipoSeguro(leida.tipo_activo, leida.ticker) };
    const n = k + 1;
    const ticker = p.ticker.trim().toUpperCase();
    const activo = p.activo.trim();
    const omitir = (motivo: string) => void r.omitidas.push({ n, texto: ticker || activo || `Posición ${n}`, fecha: null, motivo });
    const dudas = p.duda.trim() ? [p.duda.trim().replace(/\.?$/, ".")] : [];
    const cantidad = positivo(p.cantidad);

    if (p.tipo_activo === "fci") return omitir("Todavía no sumamos fondos comunes a la cartera.");

    if (CUENTAS.includes(p.tipo_activo)) {
      const enDolares = p.tipo_activo === "dolares" || p.moneda === "USD";
      const monto = p.tipo_activo === "dolares" ? (cantidad ?? (p.moneda === "USD" ? positivo(p.valor_actual) : null)) : (positivo(p.valor_actual) ?? cantidad);
      if (!monto) return omitir("No tiene saldo.");
      r.filas.push([fecha, "deposito", activo, "", enDolares ? "dolares" : p.tipo_activo, enDolares ? "USD" : "ARS", celda(monto), "", "", nota, "", ""]);
    } else {
      if (!cantidad) return omitir("No se ve cuántos tenés.");
      const divisor = POR_CIEN.includes(p.tipo_activo) ? 100 : 1;
      const costo = pagado(p, cantidad, divisor);
      const hoy = valeHoy(p, cantidad, divisor);
      const enDolares = EN_DOLARES.includes(p.tipo_activo);
      if (!enDolares && p.moneda === "USD") return omitir("Está en dólares, y la cartera lo lleva en pesos: pasá la pantalla de tu broker a pesos y sacá otra captura.");
      if (costo) r.sinFecha.push(n);

      const conCosto = costo !== null && (desde.tipo === "fecha" || !hoy);
      let total = conCosto ? costo : hoy;
      if (!total) return omitir("No se ve ni cuánto pagaste ni cuánto vale hoy.");
      if (desde.tipo === "hoy" && conCosto) return omitir("No se ve cuánto vale hoy: para sumarla, decinos desde cuándo la tenés.");
      const dia = conCosto && desde.tipo === "fecha" && desde.fecha < fecha ? desde.fecha : fecha;
      if (desde.tipo === "fecha" && !costo) dudas.push("No se ve cuánto pagaste: la contamos desde hoy, al precio de hoy.");
      if (vaEnDolares(p)) {
        const mep = mepEn(dia);
        if (!mep) return omitir(`Está en pesos, y la cartera lo lleva en dólares: no tenemos el dólar MEP del ${fechaCorta(dia, true)} para pasarla.`);
        total = total.div(mep.valor);
        dudas.push(`Estaba en pesos: la pasamos a dólares al MEP del ${fechaCorta(mep.fecha, true)} (${pesos(mep.valor)}).`);
      }
      if (noCierra(p, cantidad, divisor)) dudas.push("Los números de la captura no cierran entre sí: fijate la cantidad y lo que pagaste.");
      const unitario = total.mul(divisor).div(cantidad);
      r.filas.push([dia, "compra", activo, ticker, p.tipo_activo, enDolares ? "USD" : "ARS", celda(cantidad), celda(unitario.toDecimalPlaces(unitario.gte(1) ? 4 : 8)), "", nota, "", ""]);
    }
    r.numeros.push(n);
    if (dudas.length) r.dudas.set(n, dudas.join(" "));
  });
  return r;
}

/** Una captura ya leída. `nombre`: "Captura 2". */
export type FotoLeida = { nombre: string; lectura: LecturaFoto };

/** Dos posiciones iguales en dos capturas son la misma: pasa cuando se saca una, se baja un poco y se saca otra. */
const claveDe = (p: PosicionLeida) => [p.tipo_activo, p.ticker.trim().toUpperCase() || p.activo.trim().toLowerCase(), p.moneda, p.cantidad.trim(), p.valor_inicial.trim() || p.precio_promedio.trim()].join("|");

/**
 * Las capturas, listas para `interpretarArchivos`: de cada una, su tenencia y sus movimientos. Las posiciones se numeran
 * primero y los movimientos siguen la cuenta. `dudas`, por captura y número. `sinFecha`: si hay que preguntar desde cuándo.
 */
export function archivosDeFotos(fotos: readonly FotoLeida[], hoy: string, desde: Desde, mepEn: MepEn): { archivos: ArchivoLeido[]; dudas: Map<string, Map<number, string>>; sinFecha: Set<string> } {
  const archivos: ArchivoLeido[] = [];
  const dudas = new Map<string, Map<number, string>>();
  const sinFecha = new Set<string>();
  const vistas = new Map<string, string>();

  for (const { nombre, lectura } of fotos) {
    const enPantalla = fechaDe(lectura.fecha_tenencia);
    const fecha = enPantalla && enPantalla <= hoy ? enPantalla : hoy;
    const notas = new Map<number, string>();
    const posiciones = lectura.posiciones.slice(0, FOTOS.posicionesPorFoto);
    if (posiciones.length) {
      const t = filasDePosiciones(posiciones, fecha, desde, mepEn);
      const repetidas = new Map<number, string>();
      posiciones.forEach((p, k) => {
        const antes = vistas.get(claveDe(p));
        if (antes && antes !== nombre) repetidas.set(k + 1, antes);
        else vistas.set(claveDe(p), nombre);
      });
      const quedan = t.numeros.map((n) => !repetidas.has(n));
      archivos.push({
        nombre,
        formato: "captura-tenencia",
        fecha,
        filas: [t.filas[0]!, ...t.filas.slice(1).filter((_, i) => quedan[i])],
        numeros: t.numeros.filter((_, i) => quedan[i]),
        omitidas: [
          ...t.omitidas.filter((o) => !repetidas.has(o.n)),
          ...[...repetidas].map(([n, antes]) => ({ n, texto: posiciones[n - 1]!.ticker.trim().toUpperCase() || posiciones[n - 1]!.activo.trim(), fecha: null, motivo: `Es la misma que en ${antes}.` })),
        ],
      });
      for (const [n, duda] of t.dudas) notas.set(n, duda);
      for (const n of t.sinFecha) if (!repetidas.has(n)) sinFecha.add(`${nombre}#${n}`);
    }
    if (lectura.movimientos.length) {
      const m = filasDeLectura(lectura.movimientos);
      archivos.push({ nombre, formato: "captura-movimientos", filas: m.filas, numeros: m.dudas.map((_, i) => posiciones.length + i + 1) });
      m.dudas.forEach((duda, i) => duda && notas.set(posiciones.length + i + 1, duda));
    }
    dudas.set(nombre, notas);
  }
  return { archivos, dudas, sinFecha };
}
