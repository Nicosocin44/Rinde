import { cn } from "@/lib/cn";

/**
 * La marca de Rindecito: la "r" del logotipo con su punto de sol, en chico. Es tipografía, no un ícono: hereda el color
 * del texto que la rodea y el punto crece al pasar el mouse por el botón que la contiene (como en el logotipo). Con
 * `late`, el punto late cada 3,6 s (en el botón flotante); el latido va en un envoltorio para no pisar el del mouse.
 */
export function Monograma({ className, late = false }: { className?: string; late?: boolean }) {
  return (
    <span aria-hidden className={cn("inline-flex items-baseline font-display leading-none font-extrabold tracking-[-0.045em] [font-stretch:112%]", className)}>
      r
      <span className={cn("ml-[0.05em] inline-block", late && "rindecito-sol")}>
        <span className="block size-[0.27em] rounded-full bg-sol transition-transform duration-(--duration-base) ease-(--ease-standard) group-hover:scale-125" />
      </span>
    </span>
  );
}
