import type { Evento } from "@/lib/data/servicios/inicio";
import type { Noticia } from "@/lib/noticias";
import { ProviderMark } from "@/components/ui/provider-mark";
import { diaCercano, hace } from "@/lib/format";

/** Los titulares del momento: el medio, hace cuánto y el link a la nota. */
export function Titulares({ noticias, medios }: { noticias: Noticia[]; medios: { id: string; nombre: string }[] }) {
  const nombre = (id: string) => medios.find((m) => m.id === id)?.nombre ?? id;
  return (
    <ul className="border-t border-border">
      {noticias.map((n) => (
        <li key={n.id} className="border-b border-border">
          <a href={n.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-1.5 py-3.5">
            <span className="text-[16px] leading-[22px] font-medium text-pretty underline-offset-4 group-hover:underline">{n.titulo}</span>
            <span className="flex items-center gap-2 text-[13px] text-text-3">
              <ProviderMark medio={n.medioId} sigla={nombre(n.medioId).slice(0, 2)} tamano={20} className="rounded-[6px]" />
              {nombre(n.medioId)}, {hace(n.fecha)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Lo que viene: vencimientos, pagos y feriados, con cuánto falta. */
export function LoQueViene({ eventos, hoy }: { eventos: Evento[]; hoy: string }) {
  return (
    <ul className="border-t border-border">
      {eventos.map((e) => (
        <li key={`${e.fecha}-${e.titulo}`} className="grid min-h-13 grid-cols-[104px_minmax(0,1fr)] items-center gap-4 border-b border-border py-2.5 text-[15px]">
          <span className="tabular text-text-2">{diaCercano(e.fecha, hoy)}</span>
          <span className="font-medium">{e.titulo}</span>
        </li>
      ))}
    </ul>
  );
}
