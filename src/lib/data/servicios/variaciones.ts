import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { basesDePeriodo, hoyAR, variacionContra, type BasesPeriodo } from "@/lib/calculos";
import { ErrorDeFuente } from "../http";
import { velasAjustadas, type TipoActivo } from "./activo";

/** Variación de 1 mes y de 1 año por ticker (fracción: 0,1 = +10 %). Un ticker sin historia no aparece. */
export type VariacionesPeriodo = Record<string, { mes: number | null; anio: number | null }>;

/** Pedidos simultáneos a data912: de a pocos, para no saturar una fuente gratuita. */
const SIMULTANEOS = 8;

/**
 * Los cierres de hace 30 y 365 días de un CEDEAR o una acción, con la historia ajustada por splits y cambios de ratio,
 * igual que en la ficha. No cambian en el día: se guardan 12 horas por ticker y por fecha (la caché de Next, que
 * comparten todas las instancias). Hay cientos de CEDEARs que operan y data912 no tiene la historia de todos: para
 * esos responde 200 con un error en vez de la serie, y ese "no lo tengo" también se guarda (null), así no se vuelve a
 * pedir en cada armado. Si data912 no responde, tira error y no se guarda nada.
 */
const basesDelTicker = unstable_cache(
  async (tipo: TipoActivo, ticker: string, hoy: string): Promise<BasesPeriodo | null> => {
    try {
      const { velas } = await velasAjustadas(tipo, ticker);
      return velas.length > 0 ? basesDePeriodo(velas, hoy) : null;
    } catch (error) {
      if (error instanceof ErrorDeFuente && error.message.includes("cambió de forma")) return null;
      throw error;
    }
  },
  ["bases-periodo-v1"],
  { revalidate: 43_200 },
);

/**
 * Lo ya resuelto en el día, en la memoria de la instancia: con cientos de filas, consultar la caché de Next por cada
 * una en cada armado de la página (cada 30 segundos) suma segundos. Se vacía al cambiar el día. En los tests no se usa.
 */
type DelDia = { dia: string; bases: Map<string, BasesPeriodo | null> };
const globalConDia = globalThis as typeof globalThis & { __basesPeriodo?: DelDia };
function delDia(hoy: string): Map<string, BasesPeriodo | null> | null {
  if (process.env.NODE_ENV === "test") return null;
  if (globalConDia.__basesPeriodo?.dia !== hoy) globalConDia.__basesPeriodo = { dia: hoy, bases: new Map() };
  return globalConDia.__basesPeriodo.bases;
}

/**
 * Variación de 1 mes y de 1 año de cada fila de la tabla: su precio de ahora contra el cierre de hace 30 y 365 días.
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
    const mes = variacionContra(f.precio, b.mes);
    const anio = variacionContra(f.precio, b.anio);
    if (mes !== null || anio !== null) salida[f.ticker] = { mes, anio };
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
        // data912 no respondió: esa fila queda con "—" y se vuelve a probar en el próximo armado.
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
