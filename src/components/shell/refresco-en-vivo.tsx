"use client";

import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { mercadoAbierto } from "@/lib/data/freshness";

/** Las páginas de cripto se mueven todo el día, todos los días: no siguen el horario de BYMA. */
const CRIPTO = /^\/mercados\/cripto|^\/activo\/(btc|eth|usdt|usdc)$/i;

/**
 * Cada cuántos segundos traer precios nuevos: `abierto` con el mercado abierto (o si es cripto) y `cerrado` fuera de
 * horario, cuando los precios de BYMA no cambian. Cada pedido arma la página otra vez en el servidor: pedir de más
 * no muestra nada nuevo y consume CPU de Vercel.
 */
export function segundosHastaRefrescar(abierto: number, cerrado: number, siempreAbierto = false, ahora = new Date()): number {
  return siempreAbierto || mercadoAbierto(ahora) ? abierto : cerrado;
}

/**
 * Trae las cotizaciones nuevas sin recargar: cada tanto vuelve a pedir la página al servidor (router.refresh) y React
 * cambia solo lo que se movió. Lo que el usuario está haciendo (filtros, orden, lo que escribió) queda igual.
 * Cada 30 segundos con el mercado abierto (data912 renueva los precios cada 30) y cada `fueraDeHorario` con el mercado
 * cerrado. Con la pestaña oculta no pide nada; al volver a la pestaña, actualiza si ya pasó el tiempo.
 */
export function RefrescoEnVivo({ cadaSegundos = 30, fueraDeHorario = 300 }: { cadaSegundos?: number; fueraDeHorario?: number }) {
  const router = useRouter();
  const ruta = usePathname();
  const siempreAbierto = CRIPTO.test(ruta);
  useEffect(() => {
    let ultimo = Date.now();
    let reloj: number | undefined;
    const espera = () => segundosHastaRefrescar(cadaSegundos, fueraDeHorario, siempreAbierto) * 1000;
    const refrescar = () => {
      ultimo = Date.now();
      startTransition(() => router.refresh());
    };
    const programar = () => {
      window.clearTimeout(reloj);
      reloj = window.setTimeout(() => {
        if (!document.hidden) refrescar();
        programar();
      }, espera());
    };
    const alVolver = () => {
      if (!document.hidden && Date.now() - ultimo > espera()) {
        refrescar();
        programar();
      }
    };
    programar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.clearTimeout(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [router, cadaSegundos, fueraDeHorario, siempreAbierto]);
  return null;
}
