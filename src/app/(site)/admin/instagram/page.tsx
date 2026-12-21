import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { ConexionInstagram } from "@/components/modules/instagram/conexion-instagram";

export const metadata: Metadata = { title: "Instagram · uso interno", robots: { index: false, follow: false } };

/**
 * Página interna del equipo (noindex): conectar la cuenta de Rinde en Instagram y publicar el dólar del día. Acá vuelve
 * /api/instagram/callback con el resultado (`?ig=conectada`, `?ig=cancelada`…). Los datos los pide el navegador con la sesión.
 */
export default async function Pagina({ searchParams }: { searchParams: Promise<{ ig?: string }> }) {
  const { ig } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader titulo="Rinde en Instagram" bajada="Uso interno: la conexión de la cuenta para publicar por la API." />
      <div className="mt-8">
        <ConexionInstagram resultado={ig ?? null} />
      </div>
    </div>
  );
}
