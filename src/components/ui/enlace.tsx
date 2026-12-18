import Link from "next/link";
import type { ReactNode } from "react";

/** Un enlace dentro de una oración. El texto dice a dónde lleva ("las tasas de plazo fijo de cada banco"), nunca "acá". */
export function Enlace({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-text underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-accent">
      {children}
    </Link>
  );
}
