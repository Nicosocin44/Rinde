"use client";

import { supabase } from "@/lib/cuenta/cliente";
import type { LecturaFoto } from "./lectura";
import { FOTOS } from "./reglas";

/** Lado navegador de cargar con fotos: si se puede usar, achicar cada foto y mandarla a leer. */

export type EstadoFotos =
  | { tipo: "listo"; quedan: number | null; porDia: number }
  | { tipo: "sin-sesion" }
  | { tipo: "sin-pro" }
  | { tipo: "no-disponible" }
  | { tipo: "error" };

export type ResultadoFoto = { ok: true; lectura: LecturaFoto; quedan: number } | { ok: false; error: string; quedan?: number };

const RUTA = "/api/cartera/fotos";
const SIN_CONEXION = "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";

async function encabezados(): Promise<Record<string, string> | null> {
  const { data } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
  const t = data.session?.access_token;
  return t ? { Authorization: `Bearer ${t}` } : null;
}

export async function consultarFotos(): Promise<EstadoFotos> {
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

/**
 * La foto achicada (el lado más largo, hasta FOTOS.ladoMaximo) y en JPEG: viaja más rápido y la IA cobra por tamaño.
 * Null si el navegador no la puede abrir (por ejemplo, una foto HEIC fuera de Safari).
 */
export async function achicar(archivo: File): Promise<string | null> {
  let imagen: ImageBitmap;
  try {
    imagen = await createImageBitmap(archivo);
  } catch {
    return null;
  }
  const escala = Math.min(1, FOTOS.ladoMaximo / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;
  // Fondo blanco: una captura PNG con transparencia no queda negra en JPEG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  const url = lienzo.toDataURL("image/jpeg", 0.85);
  return url.slice(url.indexOf(",") + 1);
}

export async function leerFotoEnRinde(base64: string): Promise<ResultadoFoto> {
  try {
    const auth = await encabezados();
    if (!auth) return { ok: false, error: "Entrá con tu mail para cargar con fotos." };
    const res = await fetch(RUTA, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ imagen: base64, tipo: "image/jpeg" }), cache: "no-store" });
    const j = (await res.json().catch(() => ({}))) as { lectura?: LecturaFoto; quedan?: number; error?: string };
    if (res.ok && j.lectura) return { ok: true, lectura: j.lectura, quedan: j.quedan ?? 0 };
    return { ok: false, error: j.error ?? SIN_CONEXION, ...(typeof j.quedan === "number" ? { quedan: j.quedan } : {}) };
  } catch {
    return { ok: false, error: SIN_CONEXION };
  }
}
