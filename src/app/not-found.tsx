import type { Metadata } from "next";
import NoEncontrado from "@/components/modules/contenido/no-encontrado";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false } };

/** Una dirección que no existe: con el mismo marco del sitio (nav, pulso, footer). Un activo que no existe usa el de (site), que ya lo tiene. */
export default function NotFound() {
  return (
    <SiteLayout>
      <NoEncontrado />
    </SiteLayout>
  );
}
