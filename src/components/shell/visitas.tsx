"use client";

import { Analytics } from "@vercel/analytics/next";
import { useEffect } from "react";
import { contarVuelta } from "@/lib/hitos";
import { limpiarVisita } from "@/lib/visitas";

/** Cuenta las visitas con Vercel Web Analytics (sin cookies). En la compu no manda nada: solo en la web publicada. */
export function Visitas() {
  useEffect(() => contarVuelta(), []);
  return <Analytics beforeSend={limpiarVisita} />;
}
