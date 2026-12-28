import Link from "next/link";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";

/** Logotipo: el nombre en Archivo extra negrita y ancha, en minúscula, con un punto sol. */
export function Wordmark({ className, tamano = "md" }: { className?: string; tamano?: "md" | "lg" }) {
  return (
    <Link href="/" aria-label={`${site.name}, inicio`} className={cn("group inline-flex items-baseline rounded-(--radius-chip)", className)}>
      <span className={cn("font-display leading-none font-extrabold tracking-[-0.045em] text-text [font-stretch:112%]", tamano === "lg" ? "text-[44px]" : "text-[24px]")}>
        {site.name.toLowerCase()}
      </span>
      <span
        aria-hidden
        className={cn(
          "ml-[0.06em] inline-block rounded-full bg-sol transition-transform duration-(--duration-base) ease-(--ease-standard) group-hover:scale-125",
          tamano === "lg" ? "size-[11px]" : "size-[7px]",
        )}
      />
    </Link>
  );
}
