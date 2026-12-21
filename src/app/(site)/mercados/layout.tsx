import { ChartSpline } from "lucide-react";
import Link from "next/link";
import { BOTON_ENCABEZADO } from "@/components/modules/mercados/boton-encabezado";
import { CalendarioMercados } from "@/components/modules/mercados/calendario";
import { SiguiendoMercados } from "@/components/modules/mercados/siguiendo";
import { PageHeader } from "@/components/shell/page-header";
import { RefrescoEnVivo } from "@/components/shell/refresco-en-vivo";
import { SectionTabs } from "@/components/shell/section-tabs";
import { SECCION_MERCADOS } from "@/config/paginas";

/**
 * Las solapas: lo que se compra y las carteras de los grandes inversores. Las herramientas no van en la barra: Comparar es
 * un botón de arriba (y está en cada ficha) y Brokers va al pie de cada solapa ("Dónde comprar…"). Sus páginas siguen en
 * la misma dirección; ahí no se marca ninguna solapa.
 */
export default function MercadosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader
        seccion={SECCION_MERCADOS}
        titulo="Mercados"
        bajada="CEDEARs, acciones argentinas, bonos en dólares, cripto, opciones de GGAL y las carteras de los grandes inversores."
        acciones={
          // En el celular, tres mosaicos iguales en una fila; desde la tablet, píldoras en fila.
          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <CalendarioMercados />
            <SiguiendoMercados />
            <Link href="/mercados/comparar" className={BOTON_ENCABEZADO}>
              <ChartSpline aria-hidden className="size-[18px]" />
              Comparar
            </Link>
          </div>
        }
      />
      <SectionTabs
        etiqueta="Mercados"
        solapas={[
          { href: "/mercados", label: "CEDEARs" },
          { href: "/mercados/acciones", label: "Acciones" },
          { href: "/mercados/bonos", label: "Bonos" },
          { href: "/mercados/cripto", label: "Cripto" },
          { href: "/mercados/opciones", label: "Opciones" },
          { href: "/mercados/inversores", label: "Inversores" },
        ]}
        sinSolapa={["/mercados/comparar", "/mercados/brokers"]}
      />
      <div className="pt-8 lg:pt-12">{children}</div>
      <RefrescoEnVivo />
    </>
  );
}
