/**
 * Datos para Google (schema.org, JSON-LD): no se ven en la página. Le dicen el nombre del sitio y en qué sección está
 * cada ficha. Solo van cosas que también están en pantalla.
 */
export function DatosEstructurados({ datos }: { datos: Record<string, unknown> }) {
  // Un "<" suelto podría cerrar el script: va escapado.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...datos }).replace(/</g, "\\u003c") }} />;
}
