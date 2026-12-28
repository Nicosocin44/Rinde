import { ArrowLeft } from "lucide-react";
import Link from "next/link";

const clase = "-ml-2 inline-flex h-11 items-center gap-1.5 rounded-(--radius-control) px-2 text-chico font-medium text-text-2 hover:text-text";

/** "← Mis metas" (dentro de la misma página) o, sin `onVolver`, "← Todas las calculadoras". Mide 44 px de alto. */
export function Volver({ onVolver }: { onVolver?: () => void }) {
  return onVolver ? (
    <button type="button" onClick={onVolver} className={clase}>
      <ArrowLeft className="size-4" /> Mis metas
    </button>
  ) : (
    <Link href="/calculadoras" className={clase}>
      <ArrowLeft className="size-4" /> Todas las calculadoras
    </Link>
  );
}
