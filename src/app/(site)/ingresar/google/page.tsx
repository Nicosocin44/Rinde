import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VueltaDeGoogle } from "@/components/modules/cuenta/vuelta-de-google";
import { ingresoConGoogle } from "@/lib/cuenta/google";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false, follow: false } };

/** Adonde vuelve Google después de "Continuar con Google". Se ve apenas un instante: ingresa y sigue por donde estaba. */
export default function Pagina() {
  if (!ingresoConGoogle) notFound();
  return <VueltaDeGoogle />;
}
