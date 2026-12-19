"use client";

import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";

/**
 * El encabezado de Calculadoras. La bajada va solo en la portada: dentro de una calculadora, la calculadora ya tiene su
 * propio título, y en el celular las dos cosas juntas empujaban el primer campo casi fuera de la pantalla.
 */
export function EncabezadoCalculadoras() {
  const portada = usePathname() === "/calculadoras";
  return <PageHeader titulo="Calculadoras" bajada={portada ? "Hacé la cuenta con tus números. Cada resultado se puede compartir y cada fórmula está a la vista." : undefined} />;
}
