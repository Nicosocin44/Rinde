"use client";

import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { Migas } from "@/components/ui/datos-estructurados";
import { SECCION_CALCULADORAS } from "@/config/paginas";

/** Metas no es una cuenta suelta sino algo que se vuelve a abrir: trae su propio encabezado, con "Mis metas" o el nombre de cada una. */
export const CON_ENCABEZADO_PROPIO = "/calculadoras/metas";

/**
 * El encabezado de Calculadoras. La bajada va solo en la portada: dentro de una calculadora, la calculadora ya tiene su
 * propio título, y en el celular las dos cosas juntas empujaban el primer campo casi fuera de la pantalla.
 */
export function EncabezadoCalculadoras() {
  const pathname = usePathname();
  const portada = pathname === "/calculadoras";
  if (pathname === CON_ENCABEZADO_PROPIO) {
    return <Migas pasos={[{ nombre: SECCION_CALCULADORAS.nombre, href: SECCION_CALCULADORAS.href }, { nombre: SECCION_CALCULADORAS.paginas[pathname]!.nombre, href: pathname }]} />;
  }
  return <PageHeader seccion={SECCION_CALCULADORAS} titulo="Calculadoras" bajada={portada ? "Hacé la cuenta con tus números. Cada resultado se puede compartir y cada fórmula está a la vista." : undefined} />;
}
