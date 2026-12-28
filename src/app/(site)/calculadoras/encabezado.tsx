"use client";

import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { Migas } from "@/components/ui/datos-estructurados";
import { SECCION_CALCULADORAS } from "@/config/paginas";

/**
 * El título "Calculadoras" va solo en la portada. Adentro, cada calculadora trae el suyo (su pregunta): con los dos
 * juntos, en el celular la cuenta empezaba casi fuera de la pantalla.
 */
export function EncabezadoCalculadoras() {
  const pathname = usePathname();
  if (pathname === SECCION_CALCULADORAS.href) return <PageHeader seccion={SECCION_CALCULADORAS} titulo="Calculadoras" bajada="Tocá una, cambiale los números y mirá qué pasa." />;
  const pagina = SECCION_CALCULADORAS.paginas[pathname];
  return pagina ? <Migas pasos={[{ nombre: SECCION_CALCULADORAS.nombre, href: SECCION_CALCULADORAS.href }, { nombre: pagina.nombre, href: pathname }]} /> : null;
}
