import { site } from "@/config/site";

/** Dónde está la página dentro del sitio: "Mercados › Inversores › Warren Buffett". Google lo muestra en sus resultados. */
export function Migas({ pasos }: { pasos: { nombre: string; href: string }[] }) {
  return (
    <DatosEstructurados
      datos={{
        "@type": "BreadcrumbList",
        itemListElement: pasos.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.nombre, item: `${site.url}${p.href}` })),
      }}
    />
  );
}

/**
 * Datos para Google (schema.org, JSON-LD): no se ven en la página. Le dicen el nombre del sitio y en qué sección está
 * cada página. Solo van cosas que también están en pantalla.
 */
export function DatosEstructurados({ datos }: { datos: Record<string, unknown> }) {
  // Un "<" suelto podría cerrar el script: va escapado.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...datos }).replace(/</g, "\\u003c") }} />;
}
