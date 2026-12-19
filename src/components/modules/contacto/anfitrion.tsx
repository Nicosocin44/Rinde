"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { EVENTO_ABRIR_CONTACTO, tomarPedidoContacto } from "@/lib/contacto/abrir";

// El formulario se descarga recién cuando alguien toca "Contacto".
const PanelContacto = dynamic(() => import("./panel").then((m) => m.PanelContacto), { ssr: false });

/** Monta el formulario de contacto cuando se pide (desde el pie o desde Legal). Queda montado: si se cierra a mitad de camino, lo escrito no se pierde. */
export function AnfitrionContacto() {
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const abrir = () => {
      tomarPedidoContacto();
      setMontado(true);
      setAbierto(true);
    };
    window.addEventListener(EVENTO_ABRIR_CONTACTO, abrir);
    if (tomarPedidoContacto()) abrir();
    return () => window.removeEventListener(EVENTO_ABRIR_CONTACTO, abrir);
  }, []);

  if (!montado) return null;
  return <PanelContacto abierto={abierto} onCambio={setAbierto} />;
}
