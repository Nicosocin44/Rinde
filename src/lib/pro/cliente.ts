"use client";

import { PRO_ACTIVO } from "@/config/pro";
import { cambiarModo, modoGuardado, mostrarModo, olvidarModo, type Modo } from "@/lib/preferencias";
import { esPro, type Suscripcion } from "./estado";

/**
 * Pro en el navegador, sin cargar Supabase: una copia de hasta cuándo tiene Pro la persona (en localStorage), para que
 * el botón "Pro" responda al instante. La copia se renueva al abrir el cartel Pro y una vez por día en segundo plano.
 * Es solo para la pantalla: lo que vale es la tabla `suscripciones`.
 *
 * Quien tiene Pro ve el modo Pro sin tocar nada: al ingresar, al volver y en cada dispositivo. Ve Simple solo si lo
 * elige, y esa elección dura hasta que sale de la cuenta.
 */

export const CLAVE_PRO = "rinde:pro";
/** Cuándo contestó la base que no tiene Pro, para no preguntarle en cada página. */
const CLAVE_SIN_PRO = "rinde:sin-pro";
const DIA = 86_400_000;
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
  return !!c && ahora - c.verificado > DIA;
}

/** La base ya contestó hoy que no tiene Pro. */
export function sinProHacePoco(ahora = Date.now()): boolean {
  try {
    return ahora - Number(localStorage.getItem(CLAVE_SIN_PRO) ?? 0) < DIA;
  } catch {
    return false;
  }
}

/** Lo que contestó la base (o que salió de la cuenta): actualiza la copia y muestra el modo que corresponde. */
export function guardarPro(s: Suscripcion | null) {
  const tiene = esPro(s);
  try {
    if (tiene && s) {
      localStorage.setItem(CLAVE_PRO, JSON.stringify({ vence: s.vence, verificado: Date.now() } satisfies Copia));
      localStorage.removeItem(CLAVE_SIN_PRO);
    } else {
      localStorage.removeItem(CLAVE_PRO);
      localStorage.setItem(CLAVE_SIN_PRO, String(Date.now()));
    }
  } catch {
    // Almacenamiento bloqueado: se vuelve a consultar la próxima vez.
  }
  if (tiene) return mostrarModo(modoGuardado() ?? "pro");
  // Sin Pro no hay modo para elegir: si más adelante lo tiene, arranca en Pro.
  olvidarModo();
  mostrarModo("simple");
}

/** Al salir de la cuenta. */
export function olvidarPro() {
  if (!PRO_ACTIVO) return;
  guardarPro(null);
  try {
    localStorage.removeItem(CLAVE_SIN_PRO);
  } catch {
    // Almacenamiento bloqueado: no había nada guardado.
  }
}

// El botón Pro y el cartel se cargan por separado: si se toca "Pro" antes de que el cartel esté listo, el pedido queda
// anotado acá y el cartel se abre apenas se monta.
/** `quiereModo`: tocó "Pro" para verlo. Si resulta que lo tiene, el cartel se cierra solo y pasa a modo Pro. */
type Pedido = { quiereModo: boolean };
let pedidoPendiente: Pedido | null = null;

function pedirCartel(pedido: Pedido) {
  pedidoPendiente = pedido;
  window.dispatchEvent(new Event(EVENTO_ABRIR_PRO));
}

export function abrirPro() {
  pedirCartel({ quiereModo: false });
}

/** Para el cartel: el pedido de abrirlo, si hubo (y lo da por atendido). */
export function tomarPedidoPro(): Pedido | null {
  const pedido = pedidoPendiente;
  pedidoPendiente = null;
  return pedido;
}

/**
 * Lo que hacen el botón Simple/Pro y la paleta:
 * - sin la copia, en vez de pasar a Pro se abre el cartel (si la base dice que lo tiene, se cierra solo y pasa a Pro);
 * - ya en modo Pro, tocar "Pro" otra vez abre el cartel ("Tenés Rinde Pro": hasta cuándo y cómo cancelar). El cartel
 *   consulta la base: si la copia del navegador era vieja (Pro vencido, o de antes de que Pro fuera pago), vuelve a
 *   Simple y muestra el pago y el canje de códigos;
 * - de Simple a Pro con la copia, pasa al instante y la confirma con la base por detrás: si ya no tiene Pro, vuelve a
 *   Simple y se abre el cartel.
 */
export function pedirModo(modo: Modo) {
  if (!PRO_ACTIVO) return cambiarModo(modo);
  // Sin Pro, tocar "Simple" no es elegirlo: si después lo paga, arranca en Pro.
  if (modo === "simple") return tieneProGuardado() ? cambiarModo("simple") : mostrarModo("simple");
  if (!tieneProGuardado()) return pedirCartel({ quiereModo: true });
  if (document.documentElement.dataset.modo === "pro") return abrirPro();
  cambiarModo("pro");
  void import("./renovar")
    .then(async ({ renovarCopiaPro }) => {
      await renovarCopiaPro();
      if (!tieneProGuardado()) abrirPro();
    })
    .catch(() => {});
}
