"use client";

import { useEffect, useState } from "react";
import { PRO_ACTIVO } from "@/config/pro";
import { site } from "@/config/site";
import { cuentasDisponibles, marcarSesion } from "./config";
import { supabase } from "./cliente";
import { contarRegistro } from "@/lib/hitos";
import { olvidarModo } from "@/lib/preferencias";
import { olvidarPro } from "@/lib/pro/cliente";

/**
 * Sesión del usuario. Se entra sin contraseña: con Google, o con un código que llega al mail y se escribe en la misma
 * pantalla (con un link, en el celular, se abriría en el navegador de la app de correo y no donde estaba el usuario).
 */
export type Sesion = { estado: "no-disponible" } | { estado: "cargando" } | { estado: "sin" } | { estado: "con"; id: string; email: string };

type Usuario = { id: string; email?: string } | null | undefined;

export function useSesion(): Sesion {
  const [sesion, setSesion] = useState<Sesion>(cuentasDisponibles ? { estado: "cargando" } : { estado: "no-disponible" });

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    // Mismo usuario → mismo objeto (la sesión se renueva sola cada hora y no tiene que recargar la cartera).
    const aplicar = (u: Usuario) => {
      marcarSesion(Boolean(u));
      setSesion((antes) => (u ? (antes.estado === "con" && antes.id === u.id ? antes : { estado: "con", id: u.id, email: u.email ?? "" }) : antes.estado === "sin" ? antes : { estado: "sin" }));
    };
    void sb.auth.getSession().then(({ data }) => aplicar(data.session?.user));
    const { data } = sb.auth.onAuthStateChange((_evento, s) => aplicar(s?.user));
    return () => data.subscription.unsubscribe();
  }, []);

  return sesion;
}

/** Mensaje para humanos a partir de un error de Supabase Auth. */
export function mensajeError(error: { status?: number; code?: string; message?: string }): string {
  if (error.status === 429 || error.code?.includes("rate_limit")) {
    // "You can only request this after 40 seconds" es de esa persona; los demás topes son del sitio entero.
    if (/after \d+ second/i.test(error.message ?? "")) return "Recién te mandamos un código. Esperá un minuto y probá de nuevo.";
    return "Hay mucha gente ingresando y no podemos mandar más códigos por ahora. Probá de nuevo en un rato.";
  }
  if (error.code === "email_address_invalid" || /validate email|invalid format/i.test(error.message ?? "")) return "Revisá el mail: parece que tiene un error.";
  if (error.code === "otp_expired" || /expired|invalid|token/i.test(error.message ?? "")) return "El código no es correcto o ya venció. Revisalo o pedí uno nuevo.";
  return "No pudimos conectarnos. Probá de nuevo en un rato.";
}

export async function pedirCodigo(email: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles en este momento.";
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  return error ? mensajeError(error) : null;
}

export async function verificarCodigo(email: string, codigo: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles en este momento.";
  const { data, error } = await sb.auth.verifyOtp({ email, token: codigo, type: "email" });
  if (error) return mensajeError(error);
  contarRegistro(data.user, "mail");
  alIngresar();
  return null;
}

/** Con el comprobante que trajo Google (ver google.ts). Supabase revisa que sea de Google, para Rinde y de este ingreso. */
export async function ingresarConGoogle(comprobante: string, nonce: string): Promise<boolean> {
  const sb = supabase();
  if (!sb) return false;
  const { data, error } = await sb.auth.signInWithIdToken({ provider: "google", token: comprobante, nonce });
  if (error) return false;
  contarRegistro(data.user, "google");
  alIngresar();
  return true;
}

/** Con Rinde Pro, ingresar ya lo deja en modo Pro. No se espera la respuesta: si la base tarda, igual ingresó. */
function alIngresar() {
  if (!PRO_ACTIVO) return;
  olvidarModo();
  void import("@/lib/pro/renovar").then((m) => m.renovarCopiaPro()).catch(() => {});
}

export async function cerrarSesion(): Promise<void> {
  await supabase()?.auth.signOut();
  olvidarPro();
}

/**
 * Borra la cuenta y lo guardado en ella (función `borrar_mi_cuenta` de la base, que borra solo al usuario de la
 * sesión). Antes corta el cobro de Rinde Pro: sin la cuenta, la persona ya no podría darse de baja desde acá. Si eso no
 * se puede confirmar, no borra nada. Después cierra la sesión en este navegador. Devuelve un mensaje si no se pudo.
 */
export async function borrarCuenta(): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles en este momento.";
  const noSePudo = `No pudimos borrar tu cuenta. Probá de nuevo en un rato o escribinos a ${site.contacto}.`;
  if (PRO_ACTIVO) {
    const { llamarPro } = await import("@/lib/pro/api");
    if (!(await llamarPro("/api/pro/cancelar")).ok) return noSePudo;
  }
  const { error } = await sb.rpc("borrar_mi_cuenta");
  if (error) return noSePudo;
  // El usuario ya no existe: alcanza con olvidar la sesión en este navegador.
  await sb.auth.signOut({ scope: "local" });
  olvidarPro();
  return null;
}
