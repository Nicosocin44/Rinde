"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buscarActivos } from "@/lib/calculadoras/activos";
import type { ActivoQH } from "@/lib/calculadoras/cuentas";
import { cn } from "@/lib/cn";
import { useEsDesktop } from "@/lib/use-media";
import { Hueco } from "./frase";

const CLASE = { cedear: "CEDEAR", accion: "Acción", bono: "Bono", cripto: "Cripto" } as const;

type Props = {
  etiqueta: string;
  elegido: ActivoQH | null;
  onElegir: (a: ActivoQH) => void;
  /** Los que se ofrecen antes de escribir nada. */
  sugeridos: ActivoQH[];
  /** Se está trayendo su historia. */
  cargando?: boolean;
  cola?: string;
};

/**
 * Un hueco de la frase para elegir cualquier activo: abre un buscador con unos pocos conocidos a la vista y el resto al
 * escribir. En la compu se despliega siempre debajo del hueco (si no, saltaba de arriba a abajo al achicarse la lista); en el celular va arriba de todo, para que no lo tape el teclado.
 */
export function HuecoActivo({ etiqueta, elegido, onElegir, sugeridos, cargando = false, cola }: Props) {
  const esDesktop = useEsDesktop();
  const [abierto, setAbierto] = useState(false);
  const Raiz = esDesktop ? Popover : Dialog;
  const elegir = (a: ActivoQH) => {
    setAbierto(false);
    onElegir(a);
  };
  const buscador = <Buscador etiqueta={etiqueta} elegido={elegido?.ticker ?? null} sugeridos={sugeridos} onElegir={elegir} />;
  return (
    <Raiz.Root open={abierto} onOpenChange={setAbierto}>
      <Hueco cola={cola} lista abierto={abierto}>
        <span aria-hidden className={cn("max-w-[10.5em] truncate py-[0.2em] lg:max-w-[13em]", cargando && "animate-pulse")}>
          {elegido?.nombre ?? "elegí un activo"}
        </span>
        <ChevronDown aria-hidden strokeWidth={2.5} className="ml-[0.16em] size-[0.62em] shrink-0" />
        <Raiz.Trigger aria-label={`${etiqueta}: ${elegido?.nombre ?? "sin elegir"}. Cambiar`} className="absolute inset-x-0 -inset-y-1.5 cursor-pointer" />
      </Hueco>
      {esDesktop ? (
        <Popover.Portal>
          <Popover.Content side="bottom" align="start" sideOffset={10} collisionPadding={12} avoidCollisions={false} aria-label={etiqueta} className="menu-aparece z-50 flex max-h-[max(260px,min(440px,var(--radix-popover-content-available-height)))] w-[400px] flex-col overflow-hidden rounded-(--radius-card) border border-border bg-surface shadow-(--shadow-overlay) outline-none">
            {buscador}
          </Popover.Content>
        </Popover.Portal>
      ) : (
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim backdrop-blur-[6px]" />
          <Dialog.Content aria-describedby={undefined} className="menu-aparece fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto flex max-h-[min(520px,80dvh)] max-w-[620px] flex-col overflow-hidden rounded-(--radius-panel) border border-border bg-surface shadow-(--shadow-overlay) outline-none">
            <Dialog.Title className="sr-only">{etiqueta}</Dialog.Title>
            {buscador}
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </Raiz.Root>
  );
}

/** La lista entera se pide una sola vez, la primera vez que se abre. Si falla, se vuelve a pedir al abrir de nuevo. */
let guardada: Promise<ActivoQH[]> | null = null;
function pedirLista(): Promise<ActivoQH[]> {
  guardada ??= fetch("/api/que-hubiera/activos", { signal: AbortSignal.timeout(20_000) })
    .then((r) => (r.ok ? (r.json() as Promise<ActivoQH[]>) : Promise.reject(new Error(`La lista respondió ${r.status}`))))
    .catch((e) => {
      guardada = null;
      throw e;
    });
  return guardada;
}

function Buscador({ etiqueta, elegido, sugeridos, onElegir }: { etiqueta: string; elegido: string | null; sugeridos: ActivoQH[]; onElegir: (a: ActivoQH) => void }) {
  const [texto, setTexto] = useState("");
  const [indice, setIndice] = useState(0);
  const [lista, setLista] = useState<ActivoQH[] | "falla" | null>(null);
  const renglones = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let vivo = true;
    pedirLista()
      .then((l) => vivo && setLista(l))
      .catch(() => vivo && setLista("falla"));
    return () => {
      vivo = false;
    };
  }, []);

  const buscando = texto.trim() !== "";
  const resultados = useMemo(() => {
    // Los conocidos conservan el nombre corto que ya usa la calculadora ("ETF S&P 500").
    const cortos = new Map(sugeridos.map((s) => [s.ticker, s]));
    const todos = Array.isArray(lista) ? lista.map((a) => ({ ...a, ...cortos.get(a.ticker) })) : sugeridos;
    return buscando ? buscarActivos(todos, texto) : sugeridos;
  }, [lista, sugeridos, texto, buscando]);

  useEffect(() => {
    renglones.current?.querySelector(`[data-indice="${indice}"]`)?.scrollIntoView({ block: "nearest" });
  }, [indice]);

  const alTeclear = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setIndice((i) => Math.max(0, Math.min(resultados.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter" && resultados[indice]) {
      e.preventDefault();
      onElegir(resultados[indice]);
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-4">
        <Search aria-hidden className="size-[18px] shrink-0 text-text-3" />
        <input
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setIndice(0);
          }}
          onKeyDown={alTeclear}
          placeholder="Buscá Coca-Cola, KO, AL30…"
          aria-label={`Buscar: ${etiqueta}`}
          role="combobox"
          aria-expanded
          aria-controls="activos-qh"
          aria-activedescendant={resultados[indice] ? `qh-${resultados[indice].ticker}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="h-14 w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-text-3"
        />
      </div>
      <ul ref={renglones} id="activos-qh" role="listbox" aria-label={etiqueta} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
        {resultados.map((a, i) => (
          <li
            key={a.ticker}
            id={`qh-${a.ticker}`}
            role="option"
            aria-selected={a.ticker === elegido}
            data-indice={i}
            onMouseMove={() => setIndice(i)}
            onClick={() => onElegir(a)}
            className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-(--radius-control) px-3 py-1.5", i === indice && "bg-surface-2")}
          >
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate text-[15px]", a.ticker === elegido && "font-semibold")}>{a.nombre}</span>
              {a.nombre !== a.ticker && <span className="block font-mono text-[12px] text-text-3">{a.ticker}</span>}
            </span>
            {a.clase && <span className="shrink-0 text-micro text-text-3">{CLASE[a.clase]}</span>}
          </li>
        ))}
      </ul>
      <p role="status" className={cn("shrink-0 px-4 text-chico text-text-3", buscando && resultados.length > 0 && lista !== "falla" ? "sr-only" : "border-t border-border py-3")}>
        {lista === "falla"
          ? "No pudimos traer la lista completa. Probá de nuevo en un rato."
          : !buscando
            ? Array.isArray(lista)
              ? `Escribí para buscar entre ${lista.length} CEDEARs, acciones, bonos y cripto.`
              : "Escribí para buscar cualquier CEDEAR, acción, bono o cripto."
            : resultados.length > 0
              ? `${resultados.length} resultados`
              : lista === null
                ? "Buscando…"
                : `No encontramos «${texto.trim()}». Probá con el ticker, por ejemplo KO.`}
      </p>
    </>
  );
}
