"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { PRO_ACTIVO } from "@/config/pro";
import { EVENTO_PREGUNTAR, type PedidoRindecito } from "@/lib/rindecito/abrir";
import { Monograma } from "./monograma";

// El panel (y con él Supabase) se descarga recién cuando alguien pasa el mouse o toca el botón.
const cargarPanel = () => import("./panel").then((m) => m.PanelRindecito);
const PanelRindecito = dynamic(cargarPanel, { ssr: false });

/**
 * El botón de Rindecito: siempre abajo a la derecha. En el celular va adentro de la barra inferior (que le deja el lugar),
 * así no tapa ningún precio; en la compu, a 24 px de las esquinas, y al pasar el mouse se estira y dice su nombre.
 */
export function Rindecito() {
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  // Una pregunta que llega desde otra parte del sitio ("Contale tu meta"): abre el panel y la manda.
  const [pedido, setPedido] = useState<PedidoRindecito | null>(null);

  useEffect(() => {
    if (!PRO_ACTIVO) return;
    const alPedir = (e: Event) => {
      const texto = (e as CustomEvent<string>).detail?.trim();
      if (!texto) return;
      setMontado(true);
      setAbierto(true);
      setPedido((p) => ({ texto, n: (p?.n ?? 0) + 1 }));
    };
    window.addEventListener(EVENTO_PREGUNTAR, alPedir);
    return () => window.removeEventListener(EVENTO_PREGUNTAR, alPedir);
  }, []);

  if (!PRO_ACTIVO) return null;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Rindecito, el asistente de Rinde Pro"
        data-rindecito
        onPointerEnter={() => void cargarPanel()}
        onClick={() => {
          setMontado(true);
          setAbierto(true);
        }}
        className="group fixed right-2.5 bottom-[calc(7px+env(safe-area-inset-bottom))] z-40 flex h-[46px] items-center rounded-full bg-inverse text-on-inverse transition-transform lg:ring-2 lg:ring-white/90 dark:lg:ring-0 lg:shadow-(--shadow-overlay) duration-(--duration-micro) ease-(--ease-standard) active:scale-[0.97] lg:right-6 lg:bottom-6 lg:h-[52px]"
      >
        {/* La onda que sale del círculo cada 3,6 s (con el latido del punto). Es un hijo: el botón no se mueve. */}
        <span aria-hidden className="rindecito-onda pointer-events-none absolute inset-0 rounded-full border-2 border-sol" />
        <span className="flex size-[46px] shrink-0 lg:size-[52px] items-center justify-center">
          <Monograma late className="-mt-0.5 text-[24px] lg:text-[27px]" />
        </span>
        <span className="hidden max-w-0 overflow-hidden font-display text-[15px] font-semibold tracking-[-0.01em] whitespace-nowrap opacity-0 transition-[max-width,opacity,padding] duration-(--duration-base) ease-(--ease-standard) group-hover:max-w-32 group-hover:pr-5 group-hover:opacity-100 group-focus-visible:max-w-32 group-focus-visible:pr-5 group-focus-visible:opacity-100 lg:block">
          Rindecito
        </span>
      </button>
      {montado && <PanelRindecito abierto={abierto} onCambio={setAbierto} pedido={pedido} />}
    </>
  );
}
