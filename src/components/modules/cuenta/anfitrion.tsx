"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useShell } from "@/components/shell/shell-context";
import { EVENTO_ABRIR_CUENTA, tomarPedidoCuenta } from "@/lib/cuenta/abrir";
import { CLAVE_SESION, cuentasDisponibles, marcarSesion } from "@/lib/cuenta/config";

// El panel (y con él Supabase) se descarga recién cuando alguien toca "Ingresar" o "Tu cuenta".
const PanelCuenta = dynamic(() => import("./panel").then((m) => m.PanelCuenta), { ssr: false });

/** Monta el panel de la cuenta cuando se pide desde el menú. También pone al día el menú si se entra o se sale en otra pestaña. */
export function AnfitrionCuenta() {
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const { setMasAbierto } = useShell();

  useEffect(() => {
    if (!cuentasDisponibles) return;
    const abrir = () => {
      tomarPedidoCuenta();
      setMasAbierto(false); // En el celular, "Ingresá o creá tu cuenta" está dentro del menú "Más": se cierra y queda solo el panel.
      setMontado(true);
      setAbierto(true);
    };
    const enOtraPestana = (e: StorageEvent) => {
      if (e.key === CLAVE_SESION) marcarSesion(e.newValue !== null);
    };
    window.addEventListener(EVENTO_ABRIR_CUENTA, abrir);
    window.addEventListener("storage", enOtraPestana);
    if (tomarPedidoCuenta()) abrir();
    return () => {
      window.removeEventListener(EVENTO_ABRIR_CUENTA, abrir);
      window.removeEventListener("storage", enOtraPestana);
    };
  }, [setMasAbierto]);

  if (!montado) return null;
  return <PanelCuenta abierto={abierto} onCambio={setAbierto} />;
}
