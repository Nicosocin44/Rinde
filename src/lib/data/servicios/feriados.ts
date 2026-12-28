import { pais } from "@/config/countries/ar";
import { hoyAR } from "@/lib/calculos/fechas";
import { diasNoHabiles, NO_HABILES_RESPALDO, type DiasNoHabiles } from "@/lib/calendario/no-habiles";
import * as ad from "../adapters/argentinadatos";

/**
 * Los días sin rueda y los días sin liquidación del año actual y el siguiente. Si la API de feriados falla, usa la tabla de
 * respaldo de countries/ar.ts.
 */
export async function cargarDiasNoHabiles(): Promise<DiasNoHabiles> {
  const anio = Number(hoyAR().slice(0, 4));
  try {
    const [a, b] = await Promise.all([ad.feriados(anio), ad.feriados(anio + 1).catch(() => [])]);
    const desdeApi = [...a, ...b];
    if (desdeApi.length < 10) return NO_HABILES_RESPALDO;
    return diasNoHabiles([...desdeApi, ...pais.feriadosRespaldo.map((fecha) => ({ fecha }))]);
  } catch {
    return NO_HABILES_RESPALDO;
  }
}
