import Link from "next/link";
import { Fragment } from "react";
import { cn } from "@/lib/cn";
import { bloques, type Pedazo } from "@/lib/rindecito/formato";

/** Lo que contesta Rindecito, con su formato: párrafos, listas, cifras en negrita y links a páginas del sitio. */
export function Respuesta({ texto, onIr }: { texto: string; /** Al tocar un link (el panel se cierra). */ onIr?: () => void }) {
  return (
    <div className="flex flex-col gap-3 text-[15px] leading-6 text-text">
      {bloques(texto).map((b, i) =>
        b.tipo === "parrafo" ? (
          <p key={i} className="break-words">
            <Pedazos pedazos={b.pedazos} onIr={onIr} />
          </p>
        ) : (
          <ListaRespuesta key={i} ordenada={b.ordenada} items={b.items} onIr={onIr} />
        ),
      )}
    </div>
  );
}

function ListaRespuesta({ ordenada, items, onIr }: { ordenada: boolean; items: Pedazo[][]; onIr?: () => void }) {
  const Lista = ordenada ? "ol" : "ul";
  return (
    <Lista className={cn("flex flex-col gap-1.5 pl-5", ordenada ? "list-decimal" : "list-disc marker:text-text-3")}>
      {items.map((it, i) => (
        <li key={i} className="pl-1 break-words">
          <Pedazos pedazos={it} onIr={onIr} />
        </li>
      ))}
    </Lista>
  );
}

function Pedazos({ pedazos, onIr }: { pedazos: Pedazo[]; onIr?: () => void }) {
  return pedazos.map((p, i) => (
    <Fragment key={i}>
      {p.tipo === "texto" ? (
        p.texto
      ) : p.tipo === "negrita" ? (
        <strong className="font-semibold tabular-nums">{p.texto}</strong>
      ) : (
        <Link href={p.ruta} onClick={onIr} className="font-medium underline decoration-border-strong underline-offset-[3px] hover:decoration-text">
          {p.ruta}
        </Link>
      )}
    </Fragment>
  ));
}
