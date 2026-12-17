import Link from "next/link";
import { cn } from "@/lib/cn";

const TIPOS = [
  { href: "/calculadoras/plazo-fijo", etiqueta: "En pesos" },
  { href: "/calculadoras/plazo-fijo-uva", etiqueta: "UVA" },
  { href: "/calculadoras/plazo-fijo-dolares", etiqueta: "En dólares" },
] as const;

/** De una calculadora de plazo fijo a las otras dos. Son páginas distintas: cada una se puede compartir. */
export function TiposPlazoFijo({ actual }: { actual: (typeof TIPOS)[number]["href"] }) {
  return (
    <nav aria-label="Tipos de plazo fijo" className="mb-8">
      <ul className="inline-flex h-11 items-stretch rounded-full bg-surface-2 p-1">
        {TIPOS.map((t) => (
          <li key={t.href} className="flex">
            <Link
              href={t.href}
              aria-current={t.href === actual ? "page" : undefined}
              className={cn(
                "flex items-center rounded-full px-4 text-chico font-semibold whitespace-nowrap transition-colors duration-(--duration-short)",
                t.href === actual ? "bg-inverse text-on-inverse" : "text-text-2 hover:text-text",
              )}
            >
              {t.etiqueta}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
