"use client";

import type { ReactNode } from "react";
import { abrirContacto } from "@/lib/contacto/abrir";

/** Abre el formulario de contacto (sin salir de la página). Se ve como un link. */
export function BotonContacto({ className, children = "Contacto" }: { className?: string; children?: ReactNode }) {
  return (
    <button type="button" onClick={abrirContacto} className={className} aria-haspopup="dialog" data-testid="abrir-contacto">
      {children}
    </button>
  );
}
