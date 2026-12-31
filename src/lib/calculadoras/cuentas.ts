import {
  actualizarMonto,
  aporteNecesario,
  capitalParaRetiro,
  construirIndice,
  convertirTasa,
  inflacionAcumulada,
  interesPlazoFijo,
  nivelEnFecha,
  ordenarEscenarios,
  plazoFijoRenovado,
  porPrecio,
  proyeccion,
  sinPerder,
  sumarMeses,
  tasaPorPeriodo,
  tasaReal,
  teaDesdeTna,
  valorReal,
  type Escenario,
  type Punto,
} from "@/lib/calculos";
import type { DatosQH, SerieQH } from "@/lib/data/servicios/que-hubiera";
import type { PuntoSerie } from "@/lib/data/types";

/**
 * Las cuentas de cada calculadora, sin pantalla. Las usan la calculadora y la portada de la sección: así la respuesta
 * que se ve en la portada es, siempre, la misma con la que abre la calculadora.
 */

/** Un punto por año: lo puesto y lo que ganó. */
export type PuntoAnual = { x: number; base: number; extra: number };

const porAnio = (p: ReturnType<typeof proyeccion>): PuntoAnual[] =>
  p.filter((q) => q.periodo % 12 === 0).map((q) => ({ x: q.periodo / 12, base: q.aportado.toNumber(), extra: q.intereses.toNumber() }));

// ─────────── Interés compuesto ───────────

/** Las tasas van en porcentaje, como las escribe la persona (24,5 = 24,5 %). */
export type EntradaCompuesto = { capital: number; aporte: number; tea: number; inflacion: number; anios: number };

export const COMPUESTO_ARS = { capital: 1_000_000, aporte: 100_000, anios: 10 } as const;
/** Tasa e inflación si hoy no hay dato del día (ejemplos, en fracción). */
export const COMPUESTO_SIN_DATO = { tea: 0.25, inflacion: 0.25 } as const;
/** En dólares no hay una tasa del día para sugerir: arranca con un ejemplo, que se cambia. */
export const COMPUESTO_USD = { capital: 1_000, aporte: 100, tea: 4, inflacion: 2.5 } as const;

/** La tasa sugerida del día, como la ve la persona: una cifra decimal. */
export const enPorcentaje = (fraccion: number, decimales = 1) => Math.round(fraccion * 100 * 10 ** decimales) / 10 ** decimales;

export function cuentaCompuesto({ capital, aporte, tea, inflacion, anios }: EntradaCompuesto) {
  // Los aportes van a fin de cada mes (la opción de aportar al inicio se sacó: cambiaba muy poco y sumaba una decisión).
  const p = proyeccion(capital, aporte, tasaPorPeriodo(tea / 100, 12), anios * 12, false);
  const ultimo = p[p.length - 1]!;
  return {
    serie: porAnio(p),
    final: ultimo.total.toNumber(),
    aportado: ultimo.aportado.toNumber(),
    intereses: ultimo.intereses.toNumber(),
    /** Lo mismo, en plata de hoy. */
    real: valorReal(ultimo.total, inflacion / 100, anios).toNumber(),
  };
}

// ─────────── Jubilación ───────────

export type EntradaJubilacion = { gastoMensual: number; actual: number; anios: number; tasaReal: number; retiro: number };
export const JUBILACION: EntradaJubilacion = { gastoMensual: 1500, actual: 5_000, anios: 25, tasaReal: 4, retiro: 4 };

/** En dólares y con tasa REAL (descontada la inflación en dólares): así la meta no se "achica" sola. */
export function cuentaJubilacion({ gastoMensual, actual, anios, tasaReal: real, retiro }: EntradaJubilacion) {
  const objetivo = capitalParaRetiro(gastoMensual * 12, retiro / 100).toNumber();
  const i = tasaPorPeriodo(real / 100, 12);
  const n = anios * 12;
  const aporte = aporteNecesario(objetivo, actual, i, n, true).toNumber();
  return { objetivo, aporte, serie: porAnio(proyeccion(actual, aporte, i, n, true)), totalAportado: actual + aporte * n };
}

// ─────────── Plazo fijo ───────────

/** `inflacionMensual` va en fracción: es un dato del día, no lo escribe la persona. */
export type EntradaPlazoFijo = { monto: number; tna: number; dias: number; inflacionMensual: number };
export const PLAZO_FIJO = { monto: 1_000_000, dias: 30 } as const;
/** Con qué tasa abre si hoy no hay datos de los bancos: un ejemplo, que la persona cambia. */
export const TNA_SIN_DATO = 0.22;

export function cuentaPlazoFijo({ monto, tna, dias, inflacionMensual }: EntradaPlazoFijo) {
  const interes = interesPlazoFijo(monto, tna / 100, dias).toNumber();
  const rinde = monto > 0 ? interes / monto : interesPlazoFijo(1, tna / 100, dias).toNumber();
  const inflacionPeriodo = Math.pow(1 + inflacionMensual, dias / 30) - 1;
  return { interes, cobra: monto + interes, rinde, tea: teaDesdeTna(tna / 100, dias).toNumber(), inflacionPeriodo, real: tasaReal(rinde, inflacionPeriodo).toNumber() };
}

/** Inflación mensual esperada: el promedio de los próximos meses del REM (o 2 % si no hay dato). */
export function inflacionEsperada(rem: { valor: number }[] | null | undefined): number {
  const proximos = rem?.slice(-6) ?? [];
  return proximos.length ? proximos.reduce((a, r) => a + r.valor, 0) / proximos.length : 0.02;
}

// ─────────── Tasas ───────────

export type TipoTasa = "tna" | "tea" | "tem";
export const TASA = { valor: 24, tipo: "tna", dias: 30 } as const;

export function cuentaTasas(valor: number, tipo: TipoTasa, dias: number): Record<TipoTasa, number> {
  const r = convertirTasa(valor / 100, tipo, dias);
  return { tna: r.tna.toNumber(), tea: r.tea.toNumber(), tem: r.tem.toNumber() };
}

// ─────────── Inflación ───────────

export const INFLACION = { monto: 100_000, aniosAtras: 3 } as const;

/** La fecha con la que abre: el último mes publicado, tres años antes. */
export function fechaInicialInflacion(serie: PuntoSerie[]): { mes: number; anio: number } {
  const ultimo = serie.at(-1)!.fecha;
  return { mes: Number(ultimo.slice(5, 7)), anio: Number(ultimo.slice(0, 4)) - INFLACION.aniosAtras };
}

/** null si la fecha no está en la serie o es posterior al último dato. `camino`: cuánto valía lo mismo, mes a mes. */
export function cuentaInflacion(serie: PuntoSerie[], monto: number, anio: number, mes: number) {
  const indice = construirIndice(serie.map((p) => ({ fecha: p.fecha, valor: p.valor * 100 })));
  const clave = `${anio}-${String(mes).padStart(2, "0")}`;
  const desde = indice.findIndex((p) => p.mes === clave);
  const destino = indice.at(-1);
  if (desde < 0 || !destino || clave > serie.at(-1)!.fecha.slice(0, 7)) return null;
  const origen = indice[desde]!;
  const mensuales = serie.filter((p) => p.fecha.slice(0, 7) > clave).map((p) => p.valor * 100);
  return {
    hoy: actualizarMonto(monto, origen.indice, destino.indice).toNumber(),
    acumulada: inflacionAcumulada(mensuales).toNumber(),
    meses: mensuales.length,
    camino: indice.slice(desde).map((p) => ({ mes: p.mes, valor: actualizarMonto(monto, origen.indice, p.indice).toNumber() })),
  };
}

// ─────────── ¿Qué hubiera pasado si…? ───────────

export const PERIODOS_QH = [
  { valor: "1", etiqueta: "1 mes", meses: 1 },
  { valor: "6", etiqueta: "6 meses", meses: 6 },
  { valor: "12", etiqueta: "1 año", meses: 12 },
  { valor: "24", etiqueta: "2 años", meses: 24 },
  { valor: "60", etiqueta: "5 años", meses: 60 },
] as const;
export type PeriodoQH = (typeof PERIODOS_QH)[number]["valor"];
export const QUE_HUBIERA: { monto: number; periodo: PeriodoQH } = { monto: 1_000_000, periodo: "12" };

export type ActivoQH = { ticker: string; nombre: string; clase?: "cedear" | "accion" | "bono" | "cripto"; /** Sin historia en BYMA: es el precio de la acción en EE.UU. */ deEeuu?: boolean };
const aPuntos = (s: SerieQH): Punto[] => s.map(([fecha, valor]) => ({ fecha, valor }));

/** El nombre de una alternativa en medio de una frase: "plazo fijo", "dólar MEP"; las acciones quedan como se llaman. */
export const enFrase = (e: Pick<Escenario, "id" | "nombre">) => (e.id === "activo" ? e.nombre : e.nombre.charAt(0).toLowerCase() + e.nombre.slice(1));

/** Los activos que tienen historia para comparar, en el orden de siempre. */
export const activosDisponibles = (datos: DatosQH, activos: ActivoQH[]) => activos.filter((a) => (datos.activos[a.ticker]?.length ?? 0) > 1);

const detalleActivo = (a: ActivoQH) =>
  a.clase === "bono"
    ? `Comprás ${a.ticker}, reinvertís lo que paga y lo vendés hoy`
    : a.clase === "cripto"
      ? "Comprado con pesos al dólar cripto"
      : a.deEeuu
        ? `Con el precio de ${a.ticker} en EE.UU., al dólar MEP`
        : `Comprás ${a.ticker} en BYMA y lo vendés hoy`;

/** Por qué el activo elegido no entra en la cuenta, para contarlo abajo. La serie viene ordenada. */
export function motivoSinActivo(serie: SerieQH, desde: string): { tipo: "arranca"; fecha: string } | { tipo: "sin-precio" } {
  const primera = serie[0]?.[0];
  return primera && primera > desde ? { tipo: "arranca", fecha: primera } : { tipo: "sin-precio" };
}

/** Cuánto tendría hoy en cada alternativa, ordenado por el valor de hoy, y cuánto hacía falta para empatarle a la inflación. */
export function cuentaQueHubiera(datos: DatosQH, monto: number, periodo: PeriodoQH, activo: ActivoQH | null, hoy: string): { desde: string; necesario: number | null; escenarios: Escenario[] } {
  const desde = sumarMeses(hoy, -PERIODOS_QH.find((p) => p.valor === periodo)!.meses);
  const indice = datos.ipc.length ? construirIndice(datos.ipc.map(([fecha, v]) => ({ fecha, valor: v * 100 }))) : null;
  const proyectada = datos.remMensual !== null ? datos.remMensual * 100 : undefined;
  const nDesde = indice ? nivelEnFecha(indice, desde, proyectada) : null;
  const nHasta = indice ? nivelEnFecha(indice, hoy, proyectada) : null;
  const necesario = nDesde && nHasta ? sinPerder(monto, nDesde.toNumber(), nHasta.toNumber()) : null;
  const escenarios = ordenarEscenarios(
    monto,
    [
      { id: "quieto", nombre: "Quieto en pesos", detalle: "En la cuenta o el colchón", valor: monto },
      { id: "mep", nombre: "Dólar MEP", detalle: "Comprás dólares y los vendés hoy", valor: porPrecio(monto, aPuntos(datos.mep), desde, hoy) },
      { id: "blue", nombre: "Dólar blue", detalle: "Comprás dólares y los vendés hoy", valor: porPrecio(monto, aPuntos(datos.blue), desde, hoy) },
      { id: "pf", nombre: "Plazo fijo", detalle: "Renovado cada 30 días a la tasa promedio", valor: plazoFijoRenovado(monto, aPuntos(datos.plazoFijo), desde, hoy) },
      { id: "activo", nombre: activo?.nombre ?? "", detalle: activo ? detalleActivo(activo) : "", valor: activo ? porPrecio(monto, aPuntos(datos.activos[activo.ticker] ?? []), desde, hoy) : null },
      { id: "btc", nombre: "Bitcoin", detalle: "Comprado con pesos al dólar cripto", valor: porPrecio(monto, aPuntos(datos.bitcoin), desde, hoy) },
    ],
    necesario,
  );
  return { desde, necesario, escenarios };
}
