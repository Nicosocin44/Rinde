"use client";

import { supabase } from "@/lib/cuenta/cliente";

/** Lado navegador de Rindecito: el estado (¿puede usarlo?, ¿cuántas le quedan?), las preguntas y la charla guardada. */

export type TurnoCharla = { rol: "usuario"; texto: string } | { rol: "rindecito"; texto: string; firma: string };

export type EstadoRindecito =
  | { tipo: "listo"; quedan: number | null; porDia: number }
  | { tipo: "sin-sesion" }
  | { tipo: "sin-pro" }
  | { tipo: "no-disponible" }
  | { tipo: "error" };

export type Resultado = { ok: true; texto: string; firma: string; quedan: number } | { ok: false; error: string; quedan?: number };

const RUTA = "/api/rindecito";
const SIN_CONEXION = "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";

async function encabezados(): Promise<Record<string, string> | null> {
  const { data } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
  const t = data.session?.access_token;
  return t ? { Authorization: `Bearer ${t}` } : null;
}

export async function consultarEstado(): Promise<EstadoRindecito> {
  try {
    const auth = await encabezados();
    if (!auth) return { tipo: "sin-sesion" };
    const res = await fetch(RUTA, { headers: auth, cache: "no-store" });
    if (res.status === 401) return { tipo: "sin-sesion" };
    if (res.status === 403) return { tipo: "sin-pro" };
    if (res.status === 404) return { tipo: "no-disponible" };
    if (!res.ok) return { tipo: "error" };
    const j = (await res.json()) as { quedan: number | null; porDia: number };
    return { tipo: "listo", quedan: j.quedan, porDia: j.porDia };
  } catch {
    return { tipo: "error" };
  }
}

export type Evento = { t: string } | { r: number } | { fin: true; texto: string; firma: string; quedan: number } | { error: string; quedan?: number };

/** El texto que se ve mientras llega la respuesta, después de cada evento. */
export function aplicarEvento(texto: string, e: Evento): string {
  if ("t" in e) return texto + e.t;
  if ("r" in e) return texto.slice(0, Math.max(0, texto.length - e.r));
  if ("fin" in e) return e.texto;
  return texto;
}

export async function preguntar(charla: TurnoCharla[], alEscribir: (texto: string) => void, signal?: AbortSignal): Promise<Resultado> {
  try {
    const auth = await encabezados();
    if (!auth) return { ok: false, error: "Ingresá con tu mail para usar Rindecito." };
    const res = await fetch(RUTA, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ mensajes: charla }), signal });
    if (!res.ok || !res.body) {
      const j = (await res.json().catch(() => ({}))) as { error?: string; quedan?: number };
      return { ok: false, error: j.error ?? SIN_CONEXION, quedan: j.quedan };
    }
    const lector = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = "";
    let texto = "";
    for (;;) {
      const { value, done } = await lector.read();
      if (value) resto += value;
      const lineas = resto.split("\n");
      resto = done ? "" : lineas.pop()!;
      for (const l of lineas) {
        if (!l.trim()) continue;
        const e = JSON.parse(l) as Evento;
        texto = aplicarEvento(texto, e);
        if ("fin" in e) return { ok: true, texto: e.texto, firma: e.firma, quedan: e.quedan };
        if ("error" in e) return { ok: false, error: e.error, quedan: e.quedan };
        alEscribir(texto);
      }
      if (done) break;
    }
    return { ok: false, error: SIN_CONEXION };
  } catch {
    return { ok: false, error: SIN_CONEXION };
  }
}

// La charla queda guardada mientras la pestaña esté abierta (no en la cuenta ni en el navegador para siempre).
const CLAVE = "rinde:rindecito";

export function leerCharla(userId: string): TurnoCharla[] {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") as { userId?: string; turnos?: unknown } | null;
    if (guardada?.userId !== userId || !Array.isArray(guardada.turnos)) return [];
    const turnos = guardada.turnos.filter(
      (t): t is TurnoCharla => !!t && typeof t === "object" && typeof (t as TurnoCharla).texto === "string" && ((t as TurnoCharla).rol === "usuario" || ((t as TurnoCharla).rol === "rindecito" && typeof (t as { firma?: unknown }).firma === "string")),
    );
    // Una charla guardada siempre termina en una respuesta (la pregunta sin responder no se guarda).
    return turnos.at(-1)?.rol === "rindecito" ? turnos : [];
  } catch {
    return [];
  }
}

export function guardarCharla(userId: string, turnos: TurnoCharla[]) {
  try {
    if (turnos.length === 0) sessionStorage.removeItem(CLAVE);
    else sessionStorage.setItem(CLAVE, JSON.stringify({ userId, turnos }));
  } catch {
    // Almacenamiento bloqueado: la charla dura lo que dure el panel abierto.
  }
}
