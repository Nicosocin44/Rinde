"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { EVENTO_ABRIR_CONTACTO, tomarPedidoContacto } from "@/lib/contacto/abrir";
import type { Tramite } from "@/lib/contacto/tramites";

// Cada formulario se descarga recién cuando alguien lo toca.
const PanelContacto = dynamic(() => import("./panel").then((m) => m.PanelContacto), { ssr: false });
const PanelTramite = dynamic(() => import("./panel-tramite").then((m) => m.PanelTramite), { ssr: false });

/** Monta el formulario que se pide (desde el pie o desde Legal). Queda montado: si se cierra a mitad de camino, lo escrito no se pierde. */
export function AnfitrionContacto() {
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [tramite, setTramite] = useState<Tramite | null>(null);
  const [tramiteAbierto, setTramiteAbierto] = useState(false);

  useEffect(() => {
    const abrir = () => {
      const que = tomarPedidoContacto();
      if (!que) return;
      if (que === "consulta") {
        setMontado(true);
        setAbierto(true);
      } else {
        setTramite(que);
        setTramiteAbierto(true);
      }
    };
    window.addEventListener(EVENTO_ABRIR_CONTACTO, abrir);
    abrir();
    return () => window.removeEventListener(EVENTO_ABRIR_CONTACTO, abrir);
  }, []);

  return (
    <>
      {montado && <PanelContacto abierto={abierto} onCambio={setAbierto} />}
      {tramite && <PanelTramite key={tramite} tramite={tramite} abierto={tramiteAbierto} onCambio={setTramiteAbierto} />}
    </>
  );
}
