import { recordar } from "./data/http";
import { supabaseAdmin } from "./pro/servidor";

/**
 * Qué anda y qué no, para el servicio que avisa si algo se cae (ver docs/DEPLOY.md, "Avisos"). Se les pregunta a las
 * fuentes en el momento, sin pasar por la caché: la web sigue mostrando el último dato aunque la fuente esté caída, y
 * mirándola a ella no nos enteraríamos.
 */
export type Salud = { ok: boolean; base: boolean; fuentes: Record<string, boolean> };
type Control = () => Promise<unknown>;

const TOPE_MS = 6_000;
/** Aunque la consulten mucho, a cada fuente se le pregunta una vez por minuto. */
const CADA_S = 60;

/** Las cuatro sin las que Dólar, Pesos, Mercados o Mi cartera se quedan sin datos. */
const FUENTES_CLAVE: Record<string, string> = {
  dolarapi: "https://dolarapi.com/v1/dolares",
  argentinadatos: "https://api.argentinadatos.com/v1/finanzas/tasas/plazoFijo",
  data912: "https://data912.com/live/arg_cedears",
  criptoya: "https://criptoya.com/api/bancostodos",
};

/** Contesta bien si manda datos que se pueden leer y no están vacíos. */
async function contesta(url: string): Promise<void> {
  const r = await fetch(url, { headers: { accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(TOPE_MS) });
  if (!r.ok) throw new Error(`respondió ${r.status}`);
  const datos: unknown = await r.json();
  if (!datos || typeof datos !== "object" || Object.keys(datos).length === 0) throw new Error("respondió vacío");
}

async function base(): Promise<void> {
  const { error } = await supabaseAdmin().from("rindecito_uso").select("dia").limit(1).abortSignal(AbortSignal.timeout(TOPE_MS));
  if (error) throw new Error(error.message);
}

/** Un tropiezo suelto no es una caída: se da por caído lo que falla dos veces seguidas. */
async function anda(nombre: string, control: Control): Promise<boolean> {
  for (let intento = 0; ; intento++) {
    try {
      await control();
      return true;
    } catch (e) {
      if (intento === 0) continue;
      console.error(`[salud] ${nombre}:`, e instanceof Error ? e.message : e);
      return false;
    }
  }
}

export async function revisarSalud(controles: { base: Control; fuentes: Record<string, Control> } = { base, fuentes: Object.fromEntries(Object.entries(FUENTES_CLAVE).map(([f, url]) => [f, () => contesta(url)])) }): Promise<Salud> {
  const nombres = Object.keys(controles.fuentes);
  const [baseAnda, ...andan] = await Promise.all([anda("base", controles.base), ...nombres.map((f) => anda(f, controles.fuentes[f]!))]);
  return { ok: baseAnda! && andan.every(Boolean), base: baseAnda!, fuentes: Object.fromEntries(nombres.map((f, i) => [f, andan[i]!])) };
}

export const saludDeAhora = (): Promise<Salud> => recordar("salud", CADA_S, () => revisarSalud());
