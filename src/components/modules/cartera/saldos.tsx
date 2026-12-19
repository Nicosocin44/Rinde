"use client";

import { Eye, EyeOff } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { MASCARA, ocultarMontos } from "@/lib/format";

/**
 * Saldos ocultos: el ojo de la cartera cambia todos los importes por "$ ••••" (para mirarla en un lugar público). Los
 * porcentajes y los precios de mercado quedan: la composición se sigue entendiendo. Queda guardado en el navegador,
 * así al volver sigue oculta; si el navegador no deja guardar, dura lo que la pestaña.
 */

const CLAVE = "rinde:saldos-ocultos";
let oculto: boolean | null = null;
const avisos = new Set<() => void>();

function leer(): boolean {
  if (oculto === null) {
    try {
      oculto = localStorage.getItem(CLAVE) === "1";
    } catch {
      oculto = false;
    }
  }
  return oculto;
}

function cambiar(valor: boolean) {
  oculto = valor;
  try {
    localStorage.setItem(CLAVE, valor ? "1" : "0");
  } catch {
    // Sin almacenamiento: queda en memoria.
  }
  for (const aviso of avisos) aviso();
}

function suscribir(aviso: () => void) {
  avisos.add(aviso);
  // Otra pestaña lo cambió.
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE) return;
    oculto = e.newValue === "1";
    aviso();
  };
  window.addEventListener("storage", otraPestana);
  return () => {
    avisos.delete(aviso);
    window.removeEventListener("storage", otraPestana);
  };
}

/** `oculto`, el interruptor y `m`, que oculta los importes de un texto si corresponde. */
export function useSaldos() {
  const valor = useSyncExternalStore(suscribir, leer, () => false);
  const m = useCallback((texto: string) => (valor ? ocultarMontos(texto) : texto), [valor]);
  return { oculto: valor, alternar: () => cambiar(!valor), m };
}

/** El ojo: al lado del total de la cartera. */
export function BotonSaldos({ className }: { className?: string }) {
  const { oculto, alternar } = useSaldos();
  return (
    <IconButton aria-label={oculto ? "Mostrar saldos" : "Ocultar saldos"} aria-pressed={oculto} onClick={alternar} className={cn("size-11", className)} data-testid="ocultar-saldos">
      {oculto ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
    </IconButton>
  );
}

/** Un importe oculto en JSX: la moneda y la máscara; el lector de pantalla dice "oculto". */
export function ImporteOculto({ moneda = "$", className }: { moneda?: string; className?: string }) {
  return (
    <span className={cn("tabular whitespace-nowrap", className)}>
      <span aria-hidden>
        {moneda}&nbsp;{MASCARA}
      </span>
      <span className="sr-only">{moneda === "US$" ? "dólares" : "pesos"}, oculto</span>
    </span>
  );
}
