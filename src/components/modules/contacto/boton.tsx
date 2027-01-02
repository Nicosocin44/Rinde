"use client";

import type { ReactNode } from "react";
import { abrirContacto } from "@/lib/contacto/abrir";
import { TRAMITES, type Tramite } from "@/lib/contacto/tramites";

/** Abre el formulario de contacto (sin salir de la página). Se ve como un link. */
export function BotonContacto({ className, children = "Contacto" }: { className?: string; children?: ReactNode }) {
  return (
    <button type="button" onClick={() => abrirContacto()} className={className} aria-haspopup="dialog" data-testid="abrir-contacto">
      {children}
    </button>
  );
}

/** "Botón de arrepentimiento" o "Botón de baja de servicio": abren su formulario, sin pedir cuenta. */
export function BotonTramite({ tramite, className }: { tramite: Tramite; className?: string }) {
  return (
    <button type="button" onClick={() => abrirContacto(tramite)} className={className} aria-haspopup="dialog" data-testid={`abrir-${tramite}`}>
      {TRAMITES[tramite].boton}
    </button>
  );
}
