import { aNumero, d, hoyAR, sumarDias } from "@/lib/calculos";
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

/** Cuánto pagan en promedio los bancos por un plazo fijo en dólares. Ninguna fuente publica la de cada banco. */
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
