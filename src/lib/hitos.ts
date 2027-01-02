import { track } from "@vercel/analytics";

/**
 * Los cuatro momentos que dicen si Rinde le sirve a la gente: cuántos se registran, arman su primera meta, suman plata
 * y vuelven. A Vercel Web Analytics le llega solo el nombre del evento (y con qué se registró): nunca quién, ni montos.
 */
export type Hito = "Primera meta" | "Primer aporte" | "Volvió a la semana";

const CLAVE = "rinde:hitos";
const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;
type Guardado = { primera?: string; hechos?: string[] };

function leer(): Guardado | null {
  try {
    const g: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
    return g && typeof g === "object" ? (g as Guardado) : {};
  } catch {
    return null;
  }
}

/** Anota el hito en este navegador y lo cuenta una sola vez. Si no se puede anotar, no se cuenta: se repetiría siempre. */
export function contarHito(hito: Hito): void {
  const g = leer();
  const hechos = Array.isArray(g?.hechos) ? g.hechos : [];
  if (!g || hechos.includes(hito)) return;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ...g, hechos: [...hechos, hito] }));
  } catch {
    return;
  }
  track(hito);
}

/** En cada visita: la primera vez anota el día; desde una semana después, cuenta que volvió. */
export function contarVuelta(ahora = new Date()): void {
  const g = leer();
  if (!g) return;
  const primera = Date.parse(g.primera ?? "");
  if (Number.isFinite(primera)) {
    if (ahora.getTime() - primera >= SEMANA_MS) contarHito("Volvió a la semana");
    return;
  }
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ...g, primera: ahora.toISOString().slice(0, 10) }));
  } catch {
    // Sin dónde anotarlo, no se cuenta.
  }
}

type Cuenta = { email_confirmed_at?: string; last_sign_in_at?: string } | null | undefined;

/** Es la primera vez que entra si confirmó el mail en este mismo ingreso. Sin esos datos, se supone que no. */
export function esCuentaNueva(u: Cuenta): boolean {
  const confirmado = Date.parse(u?.email_confirmed_at ?? "");
  const ingreso = Date.parse(u?.last_sign_in_at ?? "");
  return Math.abs(ingreso - confirmado) < 5_000;
}

export function contarRegistro(u: Cuenta, con: "mail" | "google"): void {
  if (esCuentaNueva(u)) track("Registro", { con });
}
