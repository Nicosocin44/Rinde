import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { basesDePeriodo, cierresAjustados, hoyAR, variacionesDePeriodo, type BasesPeriodo } from "@/lib/calculos";
import * as yahoo from "../adapters/yahoo";
import { ErrorDeFuente } from "../http";
import { velasAjustadas, type TipoActivo } from "./activo";

/** Variación del mes y del año por ticker (fracción: 0,1 = +10 %). Un ticker sin historia no aparece. */
export type VariacionesPeriodo = Record<string, { mes: number | null; anio: number | null }>;

/** Cambia cuando cambia lo que se guarda: así no se mezcla con lo guardado por una versión anterior. */
const VERSION = "bases-periodo-v2";

/** Pedidos simultáneos a las fuentes: de a pocos, para no saturar servicios gratuitos. */
const SIMULTANEOS = 8;

/** "No tengo ese ticker": data912 responde 200 con un error en vez de la serie (no pasa el schema); Yahoo, 404. */
const noLoTiene = (e: unknown) => e instanceof ErrorDeFuente && (e.message.includes("cambió de forma") || e.message.includes("respondió 404"));

/** De data912, ajustada por splits y cambios de ratio como en la ficha. null si no tiene ese ticker. */
async function deData912(tipo: TipoActivo, ticker: string, hoy: string): Promise<BasesPeriodo | null> {
  try {
    const { velas } = await velasAjustadas(tipo, ticker);
    return velas.length > 1 ? basesDePeriodo(velas, hoy) : null;
  } catch (error) {
    if (noLoTiene(error)) return null;
    throw error;
  }
}

/** De Yahoo, el mismo CEDEAR o acción en BYMA, en pesos, con el mismo ajuste. null si no lo tiene o solo tiene el día de hoy. */
async function deYahoo(ticker: string, hoy: string): Promise<BasesPeriodo | null> {
  try {
    const velas = await yahoo.historicoBYMA(ticker);
    return velas.length > 1 ? basesDePeriodo(cierresAjustados(velas), hoy) : null;
  } catch (error) {
    if (noLoTiene(error)) return null;
    throw error;
  }
}

/**
 * Los cierres de hace 30 y 365 días de un CEDEAR o una acción. Primero data912 (la fuente de la ficha); data912 no tiene
 * la historia de muchos CEDEARs que operan, y para esos, la del mismo CEDEAR en BYMA según Yahoo. No cambian en el día:
 * se guardan 12 horas por ticker y por fecha (la caché de Next, que comparten todas las instancias). Que ninguna fuente
 * tenga el ticker también se guarda (null), así no se vuelve a pedir en cada armado. Si una fuente no responde, tira
 * error y no se guarda nada.
 */
const basesDelTicker = unstable_cache(
  async (tipo: TipoActivo, ticker: string, hoy: string): Promise<BasesPeriodo | null> => (await deData912(tipo, ticker, hoy)) ?? (await deYahoo(ticker, hoy)),
  [VERSION],
  { revalidate: 43_200 },
);

/**
 * Lo ya resuelto en el día, en la memoria de la instancia: con cientos de filas, consultar la caché de Next por cada
 * una en cada armado de la página (cada 30 segundos) suma segundos. Se vacía al cambiar el día (o la versión). En los tests no se usa.
 */
type DelDia = { dia: string; version: string; bases: Map<string, BasesPeriodo | null> };
const globalConDia = globalThis as typeof globalThis & { __basesPeriodo?: DelDia };
function delDia(hoy: string): Map<string, BasesPeriodo | null> | null {
  if (process.env.NODE_ENV === "test") return null;
  let actual = globalConDia.__basesPeriodo;
  if (actual?.dia !== hoy || actual.version !== VERSION) actual = globalConDia.__basesPeriodo = { dia: hoy, version: VERSION, bases: new Map() };
  return actual.bases;
}

/**
 * Variación del mes y del año de cada fila de la tabla: su precio de ahora contra el cierre de hace 30 y 365 días.
 * Las filas se piden en el orden en que llegan (conviene pasarlas por volumen, así las primeras que se ven salen
 * primero). Espera como mucho `plazoMs`: lo que no llegó queda con "—" y se sigue pidiendo después de mandar la página,
 * así en el próximo armado ya está guardado. Nunca tira error.
 */
export async function cargarVariacionesPeriodo(
  tipo: TipoActivo,
  filas: { ticker: string; precio: number | null }[],
  plazoMs = 8000,
): Promise<VariacionesPeriodo> {
  const hoy = hoyAR();
  const memoria = delDia(hoy);
  const salida: VariacionesPeriodo = {};
  const anotar = (f: (typeof filas)[number], b: BasesPeriodo | null) => {
    if (!b) return;
    const v = variacionesDePeriodo(f.precio, b);
    if (v.mes !== null || v.anio !== null) salida[f.ticker] = v;
  };

  const faltan: typeof filas = [];
  for (const f of filas) {
    const clave = `${tipo} ${f.ticker}`;
    if (memoria?.has(clave)) anotar(f, memoria.get(clave)!);
    else faltan.push(f);
  }

  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < faltan.length) {
      const f = faltan[siguiente++]!;
      try {
        const b = await basesDelTicker(tipo, f.ticker, hoy);
        memoria?.set(`${tipo} ${f.ticker}`, b);
        anotar(f, b);
      } catch {
        // Una fuente no respondió: esa fila queda con "—" y se vuelve a probar en el próximo armado.
      }
    }
  };
  const todos = Promise.all(Array.from({ length: Math.min(SIMULTANEOS, faltan.length) }, trabajador));
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const termino = await Promise.race([todos.then(() => true), new Promise<false>((r) => (reloj = setTimeout(() => r(false), plazoMs)))]);
  clearTimeout(reloj);
  if (!termino) {
    // Lo que falta se sigue pidiendo después de mandar la página (sin `after`, la función podría quedar congelada).
    try {
      after(() => todos);
    } catch {
      // Fuera de un pedido (tests, scripts): no hay nada que esperar.
    }
  }
  return { ...salida };
}
