"use client";

import { useCallback, useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/estados";
import { supabase } from "@/lib/cuenta/cliente";
import { useSesion, type Sesion } from "@/lib/cuenta/sesion";

/** Lo común de las páginas internas del equipo (/admin/x, /admin/instagram): pedidos con la sesión, acceso y avisos. */

export const CAMPO = "w-full rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] text-text outline-none placeholder:text-text-3 focus:border-accent";
export const CAJA = "rounded-(--radius-card) border border-border bg-surface p-6 sm:p-8";
export const SIN_CONEXION = "No pudimos conectarnos. Probá de nuevo en un rato.";

export type Carga<T> = { tipo: "cargando" } | { tipo: "listo"; estado: T } | { tipo: "error"; mensaje: string; status?: number };

/** Un pedido a una ruta del equipo, con la sesión de Rinde. */
export async function pedir(ruta: string, init: RequestInit = {}): Promise<{ status: number; cuerpo: Record<string, unknown> }> {
  const { data } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
  const t = data.session?.access_token;
  const res = await fetch(ruta, { ...init, cache: "no-store", headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) } });
  return { status: res.status, cuerpo: ((await res.json().catch(() => ({}))) as Record<string, unknown>) ?? {} };
}

export const errorDe = (cuerpo: Record<string, unknown>) => (typeof cuerpo.error === "string" ? cuerpo.error : SIN_CONEXION);

async function pedirEstado<T>(ruta: string): Promise<Carga<T>> {
  try {
    const r = await pedir(ruta);
    return r.status === 200 ? { tipo: "listo", estado: r.cuerpo as T } : { tipo: "error", mensaje: errorDe(r.cuerpo), status: r.status };
  } catch {
    return { tipo: "error", mensaje: "No pudimos conectarnos. Revisá tu conexión y probá de nuevo." };
  }
}

/** El estado de la conexión con una red (GET de `ruta`), pedido apenas hay sesión. */
export function useEstado<T>(ruta: string): { sesion: Sesion; carga: Carga<T>; recargar: () => Promise<void> } {
  const sesion = useSesion();
  const [carga, setCarga] = useState<Carga<T>>({ tipo: "cargando" });
  const quien = sesion.estado === "con" ? sesion.id : sesion.estado;
  useEffect(() => {
    if (quien === "cargando" || quien === "sin" || quien === "no-disponible") return;
    let vivo = true;
    void pedirEstado<T>(ruta).then((c) => vivo && setCarga(c));
    return () => {
      vivo = false;
    };
  }, [quien, ruta]);
  const recargar = useCallback(async () => setCarga(await pedirEstado<T>(ruta)), [ruta]);
  return { sesion, carga, recargar };
}

/** Pide el link para autorizar a Rinde en la red y va hacia allá. Devuelve el error si no se pudo. */
export async function irAAutorizar(ruta: string): Promise<string | null> {
  try {
    const r = await pedir(ruta, { method: "POST" });
    if (r.status === 200 && typeof r.cuerpo.url === "string") {
      window.location.assign(r.cuerpo.url);
      return null;
    }
    return errorDe(r.cuerpo);
  } catch {
    return SIN_CONEXION;
  }
}

/** Lo que se ve mientras no se puede usar el panel: sin sesión, cargando, no es del equipo o falló el pedido. */
export function Acceso({ sesion, carga }: { sesion: Sesion; carga: Carga<unknown> }) {
  if (sesion.estado === "no-disponible") return <ErrorState titulo="Las cuentas no están disponibles en este momento." />;
  if (sesion.estado === "sin") {
    return (
      <section className={CAJA}>
        <h2 className="text-h3">Entrá con tu cuenta de Rinde</h2>
        <p className="mt-2 max-w-xl text-text-2">Esta página es para el equipo. Entrá con tu mail desde Cartera y volvé acá.</p>
        <ButtonLink href="/cartera" variante="primario" className="mt-6">
          Ir a Cartera
        </ButtonLink>
      </section>
    );
  }
  if (carga.tipo === "error") return <ErrorState titulo={carga.status === 403 ? "Esta página es solo para el equipo de Rinde." : carga.mensaje} />;
  return (
    <section className={CAJA} aria-busy>
      <Skeleton className="h-7 w-64" />
      <Skeleton className="mt-3 h-5 w-full max-w-md" />
      <Skeleton className="mt-6 h-12 w-48 rounded-(--radius-control)" />
    </section>
  );
}

/** El aviso con el resultado de la vuelta de la red (`?x=conectada`, `?ig=cancelada`…). */
export function AvisoResultado({ titulo, detalle }: { titulo: string; detalle: string }) {
  return (
    <div role="status" className="rounded-(--radius-card) border border-border bg-surface-2 px-5 py-4">
      <p className="font-medium">{titulo}</p>
      <p className="mt-1 text-chico text-text-2">{detalle}</p>
    </div>
  );
}
