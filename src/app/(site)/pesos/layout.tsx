import { PageHeader } from "@/components/shell/page-header";
import { SectionTabs } from "@/components/shell/section-tabs";
import { SECCION_PESOS } from "@/config/paginas";

export default function PesosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader seccion={SECCION_PESOS} titulo="Tus pesos" bajada="Dónde rinden más, comparados en la misma tasa. Billeteras, fondos, plazos fijos, caución y letras del Tesoro." />
      <SectionTabs
        etiqueta="Secciones de pesos"
        // Billeteras primero: es donde está la mayoría de la plata en pesos, y /pesos lleva ahí (next.config.ts).
        solapas={[
          { href: "/pesos/billeteras", label: "Billeteras" },
          { href: "/pesos/plazo-fijo", label: "Plazo fijo" },
          { href: "/pesos/fci", label: "Fondos" },
          { href: "/pesos/caucion", label: "Caución" },
          { href: "/pesos/lecaps", label: "LECAPs" },
          { href: "/pesos/simulador", label: "Simulador" },
        ]}
      />
      <div className="pt-8 lg:pt-12">{children}</div>
    </>
  );
}
