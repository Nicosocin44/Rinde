import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { ConexionX } from "@/components/modules/x/conexion-x";

export const metadata: Metadata = { title: "X · uso interno", robots: { index: false, follow: false } };

/**
 * Página interna del equipo (noindex): conectar la cuenta de Rinde en X para publicar por la API. Acá vuelve
 * /api/x/callback con el resultado (`?x=conectada`, `?x=cancelada`…). Los datos los pide el navegador con la sesión.
 */
export default async function Pagina({ searchParams }: { searchParams: Promise<{ x?: string }> }) {
  const { x } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader titulo="Rinde en X" bajada="Uso interno: la conexión de la cuenta para publicar por la API." />
      <div className="mt-8">
        <ConexionX resultado={x ?? null} />
      </div>
    </div>
  );
}
