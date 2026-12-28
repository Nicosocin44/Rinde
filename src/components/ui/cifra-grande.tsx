import { cn } from "@/lib/cn";
import { dinero, simboloMoneda } from "@/lib/format";
import { NumberTicker } from "./number-ticker";

/** Cuánto ocupa cada carácter de la cifra, en `em` (Bricolage 800 con el espaciado de abajo). */
const ANCHO = { digito: 0.585, punto: 0.27, signo: 0.38, separacion: 0.12 } as const;

/**
 * La cifra protagonista. El signo va al 60 % y arriba, del mismo color. El tamaño sale del ancho que hay y de cuántos
 * dígitos tiene: "$ 44" y "$ 12.345.678" entran siempre en un renglón, también a 360 px.
 */
export function CifraGrande({ valor, moneda, maximo = 56, mejorSiBaja = false, className }: { valor: number; moneda: "ARS" | "USD"; /** Tope del tamaño: en px, o cualquier medida de CSS si cambia con la pantalla. */ maximo?: number | string; mejorSiBaja?: boolean; className?: string }) {
  const signo = simboloMoneda(moneda);
  const texto = dinero(valor, moneda, 0).replace(signo, "").trim();
  const digitos = texto.replace(/\D/g, "").length;
  const em = digitos * ANCHO.digito + (texto.length - digitos) * ANCHO.punto + signo.length * ANCHO.signo + ANCHO.separacion;
  return (
    <span className={cn("@container block", className)}>
      <span className="tabular flex items-start font-display leading-[0.92] font-extrabold tracking-[-0.03em]" style={{ fontSize: `min(${typeof maximo === "number" ? `${maximo}px` : maximo}, ${(100 / em).toFixed(2)}cqi)` }}>
        <span className="mt-[0.08em] mr-[0.12em] text-[0.56em] leading-none">{signo}</span>
        <NumberTicker texto={texto} valor={mejorSiBaja ? -valor : valor} />
      </span>
    </span>
  );
}
