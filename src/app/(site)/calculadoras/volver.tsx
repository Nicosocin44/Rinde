"use client";

import { usePathname } from "next/navigation";
import { Volver } from "@/components/modules/metas/volver";

/** "← Todas las calculadoras" arriba de cada calculadora (la sección no tiene solapas). Metas trae el suyo: también vuelve a "Mis metas". */
export function VolverCalculadoras() {
  const pathname = usePathname();
  if (pathname === "/calculadoras" || pathname === "/calculadoras/metas") return null;
  return (
    <div className="mb-3 lg:mb-6">
      <Volver />
    </div>
  );
}
