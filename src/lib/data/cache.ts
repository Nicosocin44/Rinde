import { congelar } from "./http";
import type { Cargado, Envelope, Fuente } from "./types";

/**
 * Último dato válido por clave, en memoria del proceso. Es la red de seguridad:
 * si una fuente falla, devolvemos lo último que funcionó, marcado como "stale" y con su hora.
 * (La caché principal es la Data Cache de Next, vía `fetch` con `revalidate`.)
 */
const globalConCache = globalThis as typeof globalThis & { __ultimoValido?: Map<string, Envelope<unknown>>; __armados?: Map<string, Armado> };
const ultimoValido = (globalConCache.__ultimoValido ??= new Map<string, Envelope<unknown>>());

/**
 * Lo ya armado, unos segundos en memoria. Traer los datos es barato (quedan guardados en http.ts), pero armarlos no:
 * agrupar las noticias y calcular la TIR de cada bono se repetía en cada visita a una ficha, y con mucha gente a la vez
 * eso ocupaba todo el procesador (prueba de carga del 27/12/2026). Los pedidos simultáneos esperan el mismo armado. Una
 * falla también se recuerda: con una fuente caída, no la llama cada visita.
 */
type Armado = { vence: number; valor: Promise<unknown> };
const armados = (globalConCache.__armados ??= new Map<string, Armado>());
const ARMADO_MS = 10_000;
/** Tope para un armado que no termina (las fuentes cortan bastante antes). */
const ARMANDO_MS = 60_000;
/** Al compilar no: cada página tiene que pasar por sus fuentes para que Next sepa cada cuánto rearmarla. */
const recuerda = () => process.env.NODE_ENV !== "test" && process.env.NEXT_PHASE !== "phase-production-build";

/**
 * Ejecuta un servicio con fallback. Nunca lanza: devuelve `{ ok: false }` con un mensaje para humanos
 * si no hay dato nuevo ni dato viejo.
 */
export function conRespaldo<T>(clave: string, fuentes: Fuente[], cargar: () => Promise<Omit<Envelope<T>, "fetchedAt" | "source">>): Promise<Cargado<T>> {
  if (!recuerda()) return armar(clave, fuentes, cargar);
  const previo = armados.get(clave);
  if (previo && previo.vence > Date.now()) return previo.valor as Promise<Cargado<T>>;
  const nuevo: Armado = { vence: Date.now() + ARMANDO_MS, valor: Promise.resolve() };
  const valor = armar(clave, fuentes, cargar).then((r) => {
    nuevo.vence = Date.now() + ARMADO_MS;
    return congelar(r);
  });
  nuevo.valor = valor;
  armados.set(clave, nuevo);
  return valor;
}

async function armar<T>(clave: string, fuentes: Fuente[], cargar: () => Promise<Omit<Envelope<T>, "fetchedAt" | "source">>): Promise<Cargado<T>> {
  try {
    const parcial = await cargar();
    const envelope: Envelope<T> = { ...parcial, source: fuentes, fetchedAt: new Date().toISOString() };
    ultimoValido.set(clave, envelope);
    return { ok: true, ...envelope };
  } catch (error) {
    const previo = ultimoValido.get(clave) as Envelope<T> | undefined;
    if (process.env.NODE_ENV !== "test") {
      console.warn(`[datos] ${clave}: ${error instanceof Error ? error.message : String(error)}${previo ? " → se muestra el último dato válido" : ""}`);
    }
    if (previo) return { ok: true, ...previo, status: "stale" };
    return { ok: false, error: mensajeHumano(error), source: fuentes };
  }
}

/** Lo último que devolvió bien un servicio, si este proceso ya lo cargó alguna vez. */
export function ultimoDato<T>(clave: string): Envelope<T> | undefined {
  return ultimoValido.get(clave) as Envelope<T> | undefined;
}

function mensajeHumano(error: unknown): string {
  const texto = error instanceof Error ? error.message : "";
  if (texto.includes("no respondió a tiempo")) return "La fuente no respondió a tiempo.";
  if (texto.includes("cambió de forma")) return "La fuente cambió el formato de sus datos.";
  if (texto.includes("respondió 4") || texto.includes("respondió 5")) return "La fuente está caída en este momento.";
  return "No pudimos conectarnos con la fuente.";
}

/** Solo para tests. */
export function vaciarRespaldo(): void {
  ultimoValido.clear();
  armados.clear();
}
