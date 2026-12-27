import type { z } from "zod";

export class ErrorDeFuente extends Error {
  constructor(
    public readonly fuente: string,
    public readonly url: string,
    mensaje: string,
  ) {
    super(`[${fuente}] ${mensaje}`);
    this.name = "ErrorDeFuente";
  }
}

type Opciones = {
  /** Id de la fuente, para los mensajes de error. */
  fuente: string;
  /** Segundos de caché (Next Data Cache). */
  revalidate: number;
  timeoutMs?: number;
  reintentos?: number;
  /** Encabezados extra (por ejemplo, el User-Agent que piden Wikidata y Wikimedia). */
  headers?: Record<string, string>;
  /** Sin la caché de fetch (respuestas de más de 2 MB, que Next no guarda): quien llama cachea el resultado. */
  sinCache?: boolean;
  /** POST con este cuerpo (BYMA Data solo responde así). Next cachea un POST solo si se le pide con force-cache. */
  cuerpoPost?: string;
};

// ───────────────────────── Memoria del proceso ─────────────────────────

/**
 * Lo ya traído y validado, en la memoria del servidor, por el mismo tiempo que la caché de Next (`revalidate`). Las
 * funciones de Vercel atienden muchos pedidos con la misma instancia: sin esto, cada página que se vuelve a armar
 * descargaba de la caché, convertía y validaba con Zod otra vez los mismos datos (paneles de miles de filas), y eso
 * era la mayor parte del consumo de CPU. Los datos no quedan más viejos que antes: vencen junto con la caché de Next.
 * Pedidos simultáneos de lo mismo comparten una sola descarga. Un error no se guarda.
 */
type Entrada = { vence: number; valor: Promise<unknown> };
const MAXIMO_ENTRADAS = 400;
const globalConMemoria = globalThis as typeof globalThis & { __memoriaFuentes?: Map<string, Entrada> };
const memoria = (globalConMemoria.__memoriaFuentes ??= new Map<string, Entrada>());
/** Un id por schema: la misma URL validada con otro schema es otra entrada. */
const idsDeSchema = new WeakMap<object, number>();
let proximoId = 0;
const idDe = (schema: object) => idsDeSchema.get(schema) ?? (idsDeSchema.set(schema, ++proximoId), proximoId);

/** En desarrollo y en los recorridos de prueba (RINDE_CONGELAR), lo guardado queda congelado: si algún código lo modificara (lo compartiría con otros pedidos), falla enseguida. */
export function congelar<T>(valor: T): T {
  if ((process.env.NODE_ENV === "production" && !process.env.RINDE_CONGELAR) || valor === null || typeof valor !== "object" || Object.isFrozen(valor)) return valor;
  for (const v of Object.values(valor)) congelar(v);
  return Object.freeze(valor);
}

export function recordar<T>(clave: string, segundos: number, cargar: () => Promise<T>, ahora = Date.now()): Promise<T> {
  // En los tests cada caso trae sus propios datos falsos: no se recuerda nada.
  if (segundos <= 0 || process.env.NODE_ENV === "test") return cargar();
  const previa = memoria.get(clave);
  if (previa && previa.vence > ahora) return previa.valor as Promise<T>;
  const valor = cargar().then(congelar);
  memoria.set(clave, { vence: ahora + segundos * 1000, valor });
  valor.catch(() => {
    if (memoria.get(clave)?.valor === valor) memoria.delete(clave);
  });
  // Tope de entradas: se van las más viejas (el Map recuerda el orden en que se agregaron).
  while (memoria.size > MAXIMO_ENTRADAS) memoria.delete(memoria.keys().next().value!);
  return valor;
}

/** Solo para tests. */
export function vaciarMemoria(): void {
  memoria.clear();
}

/**
 * Único punto de salida a Internet: fetch con timeout, un reintento, caché y validación Zod.
 * Si la respuesta no cumple el schema, falla: preferimos no mostrar nada a mostrar algo mal.
 * Lo validado queda en memoria mientras dure su `revalidate` (ver `recordar`).
 */
export function traerJson<S extends z.ZodType>(url: string, schema: S, opciones: Opciones): Promise<z.infer<S>> {
  if (opciones.sinCache) return traerJsonSinMemoria(url, schema, opciones);
  return recordar(`json ${idDe(schema)} ${url} ${opciones.cuerpoPost ?? ""}`, opciones.revalidate, () => traerJsonSinMemoria(url, schema, opciones));
}

async function traerJsonSinMemoria<S extends z.ZodType>(url: string, schema: S, opciones: Opciones): Promise<z.infer<S>> {
  const { fuente, revalidate, timeoutMs = 9000, reintentos = 1, headers = {}, sinCache = false, cuerpoPost } = opciones;
  let ultimoError: unknown;
  for (let intento = 0; intento <= reintentos; intento++) {
    try {
      const respuesta = await fetch(url, {
        headers: { accept: "application/json", ...headers },
        signal: AbortSignal.timeout(timeoutMs),
        ...(cuerpoPost !== undefined ? { method: "POST", body: cuerpoPost } : {}),
        ...(sinCache ? { cache: "no-store" as const } : cuerpoPost !== undefined ? { cache: "force-cache" as const, next: { revalidate } } : { next: { revalidate } }),
      });
      if (!respuesta.ok) throw new ErrorDeFuente(fuente, url, `respondió ${respuesta.status}`);
      const json: unknown = await respuesta.json();
      const resultado = schema.safeParse(json);
      if (!resultado.success) {
        const detalle = resultado.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ");
        throw new ErrorDeFuente(fuente, url, `la respuesta cambió de forma (${detalle})`);
      }
      return resultado.data;
    } catch (error) {
      ultimoError = error;
      if (error instanceof ErrorDeFuente && error.message.includes("cambió de forma")) break; // reintentar no ayuda
    }
  }
  if (ultimoError instanceof ErrorDeFuente) throw ultimoError;
  const motivo = ultimoError instanceof Error ? (ultimoError.name === "TimeoutError" ? "no respondió a tiempo" : ultimoError.message) : "error desconocido";
  throw new ErrorDeFuente(fuente, url, motivo);
}

/**
 * Igual que `traerJson`, pero devuelve el texto crudo (RSS/XML). La validación la hace quien lo parsea.
 */
export function traerTexto(url: string, opciones: Opciones): Promise<string> {
  if (opciones.sinCache) return traerTextoSinMemoria(url, opciones);
  return recordar(`texto ${url}`, opciones.revalidate, () => traerTextoSinMemoria(url, opciones));
}

async function traerTextoSinMemoria(url: string, opciones: Opciones): Promise<string> {
  const { fuente, revalidate, timeoutMs = 9000, reintentos = 1, headers = {}, sinCache = false } = opciones;
  let ultimoError: unknown;
  for (let intento = 0; intento <= reintentos; intento++) {
    try {
      const respuesta = await fetch(url, {
        headers: { accept: "application/rss+xml, application/xml, text/xml", "user-agent": "Mozilla/5.0 (compatible; RindeNoticias/1.0)", ...headers },
        signal: AbortSignal.timeout(timeoutMs),
        ...(sinCache ? { cache: "no-store" as const } : { next: { revalidate } }),
      });
      if (!respuesta.ok) throw new ErrorDeFuente(fuente, url, `respondió ${respuesta.status}`);
      return await respuesta.text();
    } catch (error) {
      ultimoError = error;
    }
  }
  if (ultimoError instanceof ErrorDeFuente) throw ultimoError;
  const motivo = ultimoError instanceof Error ? (ultimoError.name === "TimeoutError" ? "no respondió a tiempo" : ultimoError.message) : "error desconocido";
  throw new ErrorDeFuente(fuente, url, motivo);
}
