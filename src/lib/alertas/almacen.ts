"use client";

import Dexie, { type Table } from "dexie";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tieneProGuardado } from "@/lib/pro/cliente";
import { LIMITE_GRATIS, LIMITE_PRO, type Alerta } from "./evaluar";

/**
 * Dónde viven las alertas. Sin sesión, en el navegador (IndexedDB), como siempre. Con sesión, en la cuenta (tabla
 * `alertas`, supabase/migrations/0005_alertas.sql): así se ven en el celular y en la compu, y el servidor puede avisar
 * por mail a los usuarios Pro. Al entrar, las que había en el navegador se suben a la cuenta y se borran de acá.
 *
 * Supabase se carga solo si hay una sesión guardada: el vigía corre en todas las pantallas.
 */
class BaseAlertas extends Dexie {
  alertas!: Table<Alerta, string>;
  constructor() {
    super("rinde-alertas");
    this.version(1).stores({ alertas: "id, tipo" });
  }
}

let base: BaseAlertas | null = null;
const db = () => (base ??= new BaseAlertas());
const AVISO = "rinde:alertas";
/** El vigía revisa cada 3 minutos: la lista de la cuenta se vuelve a pedir cada 5 (o al cambiarla desde acá). */
const VIGENCIA_MS = 5 * 60 * 1000;

type Cuenta = { sb: SupabaseClient; id: string };

async function cuenta(): Promise<Cuenta | null> {
  const { haySesionGuardada } = await import("@/lib/cuenta/config");
  if (!haySesionGuardada()) return null;
  const { supabase } = await import("@/lib/cuenta/cliente");
  const sb = supabase();
  const usuario = sb ? (await sb.auth.getSession()).data.session?.user : undefined;
  return sb && usuario ? { sb, id: usuario.id } : null;
}

const ordenar = (lista: Alerta[]) => lista.sort((a, b) => b.creada.localeCompare(a.creada));
const fila = (usuario: string, a: Alerta) => ({ user_id: usuario, id: a.id, datos: a, activa: a.activa, actualizado: new Date().toISOString() });

async function listarLocal(): Promise<Alerta[]> {
  try {
    return ordenar(await db().alertas.toArray());
  } catch {
    return [];
  }
}

let copia: { usuario: string; lista: Alerta[]; hora: number } | null = null;
const subidas = new Set<string>();

/** Las alertas que quedaron en el navegador de antes de entrar: se suman a la cuenta (una vez por sesión). */
async function subirLocales(c: Cuenta): Promise<void> {
  if (subidas.has(c.id)) return;
  const locales = await listarLocal();
  if (locales.length > 0) {
    const { error } = await c.sb.from("alertas").upsert(locales.map((a) => fila(c.id, a)), { onConflict: "user_id,id" });
    if (error) throw new Error(error.message);
    await db().alertas.clear();
  }
  subidas.add(c.id);
}

/**
 * Las alertas de la persona, de la más nueva a la más vieja. Con sesión, si la cuenta no responde, tira un error (una
 * lista vacía haría pensar que no tiene alertas). `fresca`: no usa la copia de los últimos minutos.
 */
export async function listarAlertas({ fresca = false }: { fresca?: boolean } = {}): Promise<Alerta[]> {
  const c = await cuenta();
  if (!c) return listarLocal();
  if (!fresca && copia?.usuario === c.id && Date.now() - copia.hora < VIGENCIA_MS) return [...copia.lista];
  await subirLocales(c).catch(() => {}); // sin conexión o sin IndexedDB: se reintenta la próxima vez
  const { data, error } = await c.sb.from("alertas").select("datos").limit(500);
  if (error) throw new Error(error.message);
  const lista = ordenar((data ?? []).map((r) => r.datos as Alerta));
  copia = { usuario: c.id, lista, hora: Date.now() };
  return [...lista];
}

export async function guardarAlerta(a: Alerta): Promise<void> {
  const c = await cuenta();
  if (c) {
    const { error } = await c.sb.from("alertas").upsert(fila(c.id, a), { onConflict: "user_id,id" });
    if (error) throw new Error(error.message);
    if (copia?.usuario === c.id) copia = { ...copia, lista: ordenar([a, ...copia.lista.filter((x) => x.id !== a.id)]) };
  } else {
    await db().alertas.put(a);
  }
  window.dispatchEvent(new Event(AVISO));
}

export async function borrarAlerta(id: string): Promise<void> {
  const c = await cuenta();
  if (c) {
    const { error } = await c.sb.from("alertas").delete().eq("user_id", c.id).eq("id", id);
    if (error) throw new Error(error.message);
    if (copia?.usuario === c.id) copia = { ...copia, lista: copia.lista.filter((x) => x.id !== id) };
  } else {
    await db().alertas.delete(id);
  }
  window.dispatchEvent(new Event(AVISO));
}

export function alCambiarAlertas(fn: () => void): () => void {
  window.addEventListener(AVISO, fn);
  return () => window.removeEventListener(AVISO, fn);
}

/** Cuántas alertas activas puede tener: más con Rinde Pro (la copia del navegador, que se renueva una vez por día). */
export function limiteDeAlertas(): { limite: number; pro: boolean } {
  const pro = tieneProGuardado();
  return { limite: pro ? LIMITE_PRO : LIMITE_GRATIS, pro };
}

/** El aviso cuando ya no entra otra alerta activa. */
export function mensajeLimite({ limite, pro }: { limite: number; pro: boolean }): string {
  return pro
    ? `Ya tenés ${limite} alertas activas, el máximo. Pausá una para crear otra.`
    : `Ya tenés ${limite} alertas activas, el máximo del plan gratuito. Pausá una para crear otra. Con Rinde Pro podés tener hasta ${LIMITE_PRO}.`;
}

/** Si las alertas de esta persona también llegan por mail (Rinde Pro con sesión). Para el texto de los avisos. */
export async function avisaPorMail(): Promise<boolean> {
  return tieneProGuardado() && (await cuenta()) !== null;
}
