"use client";

import { ChevronRight, CircleUserRound } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { abrirCuenta } from "@/lib/cuenta/abrir";
import { cuentasDisponibles } from "@/lib/cuenta/config";

/*
 * "Ingresar" en el menú. Con una sesión guardada, el mismo lugar dice "Tu cuenta". Las dos versiones están en el HTML y
 * el CSS muestra la que va (`con-sesion:`, según `data-sesion` en <html>): no parpadea ni carga Supabase. Tocarlo abre
 * el panel de la cuenta (lo monta `AnfitrionCuenta`).
 */

/** En la barra de arriba (computadora): "Ingresar" como texto; con sesión, un ícono. */
export function BotonCuenta() {
  if (!cuentasDisponibles) return null;
  return (
    <>
      <button
        type="button"
        onClick={abrirCuenta}
        aria-haspopup="dialog"
        className="inline-flex h-9 items-center rounded-(--radius-control) px-3 text-[15px] font-medium text-text-2 transition-colors hover:bg-surface-2 hover:text-text con-sesion:hidden"
        data-testid="menu-entrar"
      >
        Ingresar
      </button>
      {/* IconButton ya trae su `inline-flex`: lo esconde el envoltorio, que con sesión no ocupa lugar propio. */}
      <span className="hidden con-sesion:contents">
        <IconButton aria-label="Tu cuenta" aria-haspopup="dialog" onClick={abrirCuenta} data-testid="menu-tu-cuenta">
          <CircleUserRound />
        </IconButton>
      </span>
    </>
  );
}

/** Arriba de todo en el menú "Más" (celular). */
export function FilaCuenta() {
  if (!cuentasDisponibles) return null;
  return (
    <button
      type="button"
      onClick={abrirCuenta}
      aria-haspopup="dialog"
      className="presionable flex w-full items-center gap-3 rounded-(--radius-control) border border-border px-4 py-3 text-left"
      data-testid="mas-cuenta"
    >
      <CircleUserRound className="size-5 shrink-0 text-text-2" strokeWidth={1.75} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-medium con-sesion:hidden">Ingresá con tu mail</span>
        <span className="hidden text-[15px] font-medium con-sesion:inline">Tu cuenta</span>
        <span className="text-chico text-text-3 con-sesion:hidden">Tu cartera en el celular y en la compu. Sin contraseña.</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-3" />
    </button>
  );
}
