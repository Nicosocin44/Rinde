import Link from "next/link";
import { LOGOS_ACTIVOS } from "@/config/logos";
import { cn } from "@/lib/cn";
import { ProviderMark } from "./provider-mark";

/**
 * El activo del que habla una noticia: su logo (si lo tenemos) y el ticker en la letra del sitio, sobre un fondo
 * suave. Lleva a su ficha. Sin borde ni letra monoespaciada: así se ve como en las apps de inversión, no como código.
 */
export function TickerTag({ ticker, className }: { ticker: string; className?: string }) {
  const conLogo = LOGOS_ACTIVOS.has(ticker);
  return (
    <Link
      href={`/activo/${encodeURIComponent(ticker)}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[8px] bg-surface-2 py-1 pr-2.5 text-[13px] leading-5 font-semibold tracking-[-0.01em] text-text transition-colors hover:bg-border",
        conLogo ? "pl-1" : "pl-2.5",
        className,
      )}
    >
      {conLogo && <ProviderMark activo={ticker} tamano={20} className="rounded-[6px]" />}
      {ticker}
    </Link>
  );
}
