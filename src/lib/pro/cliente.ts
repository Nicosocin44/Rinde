"use client";

import { PRO_ACTIVO } from "@/config/pro";
import { cambiarModo, type Modo } from "@/lib/preferencias";
import { esPro, type Suscripcion } from "./estado";

/**
 * Pro en el navegador, sin cargar Supabase: una copia de hasta cuándo tiene Pro la persona (en localStorage), para que
 * el botón "Pro" responda al instante. La copia se renueva al abrir el cartel Pro y una vez por día en segundo plano.
 * Es solo para la pantalla: lo que vale es la tabla `suscripciones`.
 */

export const CLAVE_PRO = "rinde:pro";
export const EVENTO_ABRIR_PRO = "rinde:abrir-pro";

type Copia = { vence: string | null; verificado: number };

function leerCopia(): Copia | null {
  try {
    const crudo = localStorage.getItem(CLAVE_PRO);
    return crudo ? (JSON.parse(crudo) as Copia) : null;
  } catch {
    return null;
  }
}

export function tieneProGuardado(ahora = Date.now()): boolean {
  const c = leerCopia();
  return !!c && (c.vence === null || Date.parse(c.vence) > ahora);
}

/** Hace falta volver a preguntarle a la base (pasó un día desde la última vez). */
export function copiaVieja(ahora = Date.now()): boolean {
  const c = leerCopia();
  return !!c && ahora - c.verificado > 86_400_000;
}

export function guardarPro(s: Suscripcion | null) {
  try {
    if (esPro(s) && s) localStorage.setItem(CLAVE_PRO, JSON.stringify({ vence: s.vence, verificado: Date.now() } satisfies Copia));
    else localStorage.removeItem(CLAVE_PRO);
  } catch {
    // Almacenamiento bloqueado: se vuelve a consultar la próxima vez.
  }
  if (!esPro(s) && document.documentElement.dataset.modo === "pro") cambiarModo("simple");
}

export function olvidarPro() {
  guardarPro(null);
}

// El botón Pro y el cartel se cargan por separado: si se toca "Pro" antes de que el cartel esté listo, el pedido queda
// anotado acá y el cartel se abre apenas se monta.
let pedidoPendiente = false;

export function abrirPro() {
  pedidoPendiente = true;
  window.dispatchEvent(new Event(EVENTO_ABRIR_PRO));
}

/** Para el cartel: si hubo un pedido de abrirlo (y lo da por atendido). */
export function tomarPedidoPro(): boolean {
  const habia = pedidoPendiente;
  pedidoPendiente = false;
  return habia;
}

/**
 * Lo que hacen el botón Simple/Pro y la paleta:
 * - sin Pro, en vez de pasar a Pro se abre el cartel;
 * - ya en modo Pro, tocar "Pro" otra vez abre el cartel ("Tenés Rinde Pro": hasta cuándo y cómo cancelar). El cartel
 *   consulta la base: si la copia del navegador era vieja (Pro vencido, o de antes de que Pro fuera pago), vuelve a
 *   Simple y muestra el pago y el canje de códigos;
 * - de Simple a Pro con la copia, pasa al instante y la confirma con la base por detrás: si ya no tiene Pro, vuelve a
 *   Simple y se abre el cartel.
 */
export function pedirModo(modo: Modo) {
  if (modo !== "pro" || !PRO_ACTIVO) return cambiarModo(modo);
  if (!tieneProGuardado()) return abrirPro();
  if (document.documentElement.dataset.modo === "pro") return abrirPro();
  cambiarModo("pro");
  void import("./renovar")
    .then(async ({ renovarCopiaPro }) => {
      await renovarCopiaPro();
      if (!tieneProGuardado()) abrirPro();
    })
    .catch(() => {});
}
