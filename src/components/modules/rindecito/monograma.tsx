import { cn } from "@/lib/cn";

/**
 * La marca de Rindecito: la "r" del logotipo con su punto de sol, en chico. Es tipografía, no un ícono: hereda el color
 * del texto que la rodea y el punto crece al pasar el mouse por el botón que la contiene (como en el logotipo).
 */
export function Monograma({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-baseline font-display leading-none font-extrabold tracking-[-0.06em]", className)}>
      r
      <span className="ml-[0.05em] inline-block size-[0.27em] rounded-full bg-sol transition-transform duration-(--duration-base) ease-(--ease-rebote) group-hover:scale-150" />
    </span>
  );
}
