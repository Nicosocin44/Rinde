import { resolverProveedor } from "@data/ar/proveedores";
import { aNumero, d, hoyAR, sumarDias, teaDesdeTna } from "@/lib/calculos";
import { plazosFijosDolares, plazosFijosUvaPeriodicos, plazosFijosUvaPrecancelables } from "../adapters/argentinadatos";
import { serieBcra, VARIABLES_BCRA } from "../adapters/bcra";
import { conRespaldo } from "../cache";
import { estadoPeriodico } from "../freshness";
import { FUENTES } from "../types";

type Punto = { fecha: string; valor: number };

export type PlazoFijoDolares = {
  /** TNA promedio (fracción) de los depósitos en dólares de los últimos días informados. */
  hasta59: number;
  desde60: number;
  /** El primero y el último de esos días. */
  periodo: { desde: string; hasta: string };
  /** Promedio de cada mes, del más nuevo al más viejo. */
  meses: { mes: string; hasta59: number; desde60: number }[];
  /** El tipo de cambio de referencia del BCRA (mayorista): con ese se pasa a pesos el tope de la garantía. null si faltó. */
  referencia: number | null;
};

export type Uva = {
  /** La de hoy. */
  hoy: Punto;
  /** La última publicada: el BCRA la adelanta hasta el 15 del mes que viene. */
  ultima: Punto;
  /** Cuánto subió en los últimos doce meses (fracción). null si falta el dato de hace un año. */
  interanual: number | null;
};

/** Lo que publica un banco, por plazo en días (TNA como fracción). */
export type TasasDeBanco = { id: string; banco: string; proveedorId: string; porPlazo: Record<number, number> };
/** En UVA la TNA es el interés extra. Si se puede cortar antes: la TNA fija que paga en ese caso, o null si no la informa. */
export type TasasUvaDeBanco = TasasDeBanco & { corte: { tna: number | null } | false };

export const PLAZOS_DOLARES = [30, 60, 90, 180, 365] as const;
export const PLAZOS_UVA = [90, 180, 365] as const;

/** Cuántos días se promedian: la tasa en dólares salta mucho de un día a otro, porque son pocos depósitos. */
const DIAS_PROMEDIO = 5;

const promedio = (valores: number[]) => aNumero(valores.reduce((a, v) => a.plus(v), d(0)).div(valores.length));
const porMes = (serie: Punto[]) => {
  const meses = new Map<string, number[]>();
  for (const p of serie) meses.set(p.fecha.slice(0, 7), [...(meses.get(p.fecha.slice(0, 7)) ?? []), p.valor]);
  return new Map([...meses].map(([mes, valores]) => [mes, promedio(valores)]));
};

/** Las dos series del BCRA, en tanto por ciento → lo que usan la calculadora y la tabla. Deja afuera tasas imposibles. */
export function armarPlazoFijoDolares(a30: Punto[], a60: Punto[], referencia: number | null = null): PlazoFijoDolares {
  const limpiar = (serie: Punto[]) => serie.filter((p) => p.valor > 0 && p.valor < 15).map((p) => ({ fecha: p.fecha, valor: aNumero(d(p.valor).div(100)) }));
  const [corta, larga] = [limpiar(a30), limpiar(a60)];
  const ultimos = corta.slice(-DIAS_PROMEDIO);
  const ultimosLargos = larga.slice(-DIAS_PROMEDIO);
  if (ultimos.length < DIAS_PROMEDIO || ultimosLargos.length < DIAS_PROMEDIO) throw new Error("El BCRA no trajo las tasas en dólares");
  const [mesesCorta, mesesLarga] = [porMes(corta), porMes(larga)];
  return {
    hasta59: promedio(ultimos.map((p) => p.valor)),
    desde60: promedio(ultimosLargos.map((p) => p.valor)),
    periodo: { desde: ultimos[0]!.fecha, hasta: ultimos.at(-1)!.fecha },
    meses: [...mesesCorta]
      .flatMap(([mes, hasta59]) => (mesesLarga.has(mes) ? [{ mes, hasta59, desde60: mesesLarga.get(mes)! }] : []))
      .sort((a, b) => b.mes.localeCompare(a.mes))
      .slice(0, 12),
    referencia,
  };
}

type Tramo = { plazoMinDias: number; plazoMaxDias: number | null; tna: number; tea: number };

/**
 * La TNA del tramo que cubre cada plazo. Queda afuera si es imposible (más de 15 %) o si no coincide con la TEA que
 * informa la misma fuente: una de las dos está mal cargada y no sabemos cuál (pasa con el UVA del Banco del Sol a 90 días).
 */
function porPlazos(tramos: Tramo[], plazos: readonly number[]): Record<number, number> {
  const sana = (t: Tramo, dias: number) => t.tna > 0 && t.tna < 0.15 && Math.abs(aNumero(teaDesdeTna(t.tna, dias)) - t.tea) <= 0.0015;
  return Object.fromEntries(
    plazos.flatMap((dias) => {
      const t = tramos.find((x) => dias >= x.plazoMinDias && dias <= (x.plazoMaxDias ?? Infinity) && sana(x, dias));
      return t ? [[dias, t.tna]] : [];
    }),
  );
}

/** De mayor a menor en el plazo más corto; si empatan o falta, se desempata con el que sigue. */
function ordenar<T extends TasasDeBanco>(bancos: T[], plazos: readonly number[]): T[] {
  return bancos
    .filter((b) => Object.keys(b.porPlazo).length > 0)
    .sort((a, b) => plazos.map((p) => (b.porPlazo[p] ?? 0) - (a.porPlazo[p] ?? 0)).find((x) => x !== 0) ?? a.banco.localeCompare(b.banco, "es"));
}

export function armarBancosEnDolares(filas: { entidad: string; tasas: Tramo[] }[]): TasasDeBanco[] {
  return ordenar(
    filas.map((f) => {
      const p = resolverProveedor(f.entidad, "banco");
      return { id: p.id, banco: p.nombre, proveedorId: p.id, porPlazo: porPlazos(f.tasas, PLAZOS_DOLARES) };
    }),
    PLAZOS_DOLARES,
  );
}

export function armarBancosUva(periodicos: { entidad: string; tasas: Tramo[] }[], precancelables: (Tramo & { entidad: string; tnaPrecancelacion: number | null })[]): TasasUvaDeBanco[] {
  const fijos = periodicos.map((f): TasasUvaDeBanco => {
    const p = resolverProveedor(f.entidad, "banco");
    return { id: `${p.id}-periodico`, banco: p.nombre, proveedorId: p.id, porPlazo: porPlazos(f.tasas, PLAZOS_UVA), corte: false };
  });
  const cortables = [...new Set(precancelables.map((f) => f.entidad))].map((entidad): TasasUvaDeBanco => {
    const p = resolverProveedor(entidad, "banco");
    const filas = precancelables.filter((f) => f.entidad === entidad);
    return { id: p.id, banco: p.nombre, proveedorId: p.id, porPlazo: porPlazos(filas, PLAZOS_UVA), corte: { tna: filas.find((f) => f.tnaPrecancelacion)?.tnaPrecancelacion ?? null } };
  });
  return ordenar([...fijos, ...cortables], PLAZOS_UVA);
}

/** Si falla esta fuente, la calculadora (que usa el BCRA) sigue andando sin la tabla. La fuente no dice de qué día es cada tasa. */
export async function cargarBancosEnDolares() {
  return conRespaldo<TasasDeBanco[]>("plazo-fijo-dolares-bancos", [FUENTES.argentinadatos], async () => ({ data: armarBancosEnDolares(await plazosFijosDolares()), asOf: hoyAR(), status: "close" }));
}

export async function cargarBancosUva() {
  return conRespaldo<TasasUvaDeBanco[]>("plazo-fijo-uva-bancos", [FUENTES.argentinadatos], async () => {
    const [periodicos, precancelables] = await Promise.all([plazosFijosUvaPeriodicos(), plazosFijosUvaPrecancelables()]);
    return { data: armarBancosUva(periodicos, precancelables), asOf: hoyAR(), status: "close" };
  });
}

/** Cuánto pagan en promedio los bancos por un plazo fijo en dólares, según el BCRA. */
export async function cargarPlazoFijoDolares() {
  return conRespaldo<PlazoFijoDolares>("plazo-fijo-dolares", [FUENTES.bcra], async () => {
    const hoy = hoyAR();
    // Doce meses enteros: desde el primer día del mes de hace once.
    const desde = `${sumarDias(hoy, -335).slice(0, 7)}-01`;
    const [a30, a60, mayorista] = await Promise.all([
      serieBcra(VARIABLES_BCRA.plazoFijoDolares30, desde, hoy),
      serieBcra(VARIABLES_BCRA.plazoFijoDolares60, desde, hoy),
      serieBcra(VARIABLES_BCRA.tipoCambioMayorista, sumarDias(hoy, -15), hoy).catch(() => []),
    ]);
    const data = armarPlazoFijoDolares(a30, a60, mayorista.at(-1)?.valor ?? null);
    return { data, asOf: data.periodo.hasta, status: estadoPeriodico(data.periodo.hasta, 8) };
  });
}

export function armarUva(serie: Punto[], hoy: string): Uva {
  const validas = serie.filter((p) => p.valor > 0);
  const deHoy = validas.findLast((p) => p.fecha <= hoy);
  const ultima = validas.at(-1);
  if (!deHoy || !ultima || deHoy.fecha < sumarDias(hoy, -5)) throw new Error("El BCRA no trajo la UVA de hoy");
  const previa = validas.find((p) => p.fecha === sumarDias(deHoy.fecha, -365));
  return { hoy: deHoy, ultima, interanual: previa ? aNumero(d(deHoy.valor).div(previa.valor).minus(1)) : null };
}

export async function cargarUva() {
  return conRespaldo<Uva>("uva", [FUENTES.bcra], async () => {
    const hoy = hoyAR();
    const data = armarUva(await serieBcra(VARIABLES_BCRA.uva, sumarDias(hoy, -370), sumarDias(hoy, 60)), hoy);
    return { data, asOf: data.hoy.fecha, status: "close" };
  });
}
