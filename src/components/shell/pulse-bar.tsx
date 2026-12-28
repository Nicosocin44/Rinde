"use client";

import { useEffect, useState } from "react";
import { Cifra } from "@/components/ui/cifra";
import { Delta } from "@/components/ui/delta";
import { textoUltimoDato } from "@/components/ui/estado-dato";
import { PuntoVivo } from "@/components/ui/frescura";
import type { Pulso } from "@/lib/data/types";
import { cn } from "@/lib/cn";
import { porcentaje } from "@/lib/format";
import { segundosHastaRefrescar } from "./refresco-en-vivo";

/**
 * Barra de pulso (desktop): la primera línea de la pizarra, pegada al menú. Los dólares, el riesgo país y la mejor tasa,
 * con number ticker. No es un marquee: son valores quietos que se actualizan cada 30 segundos (cada 5 minutos con el
 * mercado cerrado).
 */
export function PulseBar({ inicial }: { inicial: Pulso }) {
  const [pulso, setPulso] = useState(inicial);

  useEffect(() => {
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const actualizar = async () => {
      if (!document.hidden) {
        try {
          const r = await fetch("/api/pulso", { cache: "no-store" });
          if (r.ok) setPulso((await r.json()) as Pulso);
        } catch {
          // Sin conexión: quedan los últimos valores.
        }
      }
      // Cada 30 segundos con el mercado abierto; fuera de horario estos valores no cambian: cada 5 minutos.
      reloj = setTimeout(actualizar, segundosHastaRefrescar(30, 300) * 1000);
    };
    reloj = setTimeout(actualizar, segundosHastaRefrescar(30, 300) * 1000);
    return () => clearTimeout(reloj);
  }, []);

  return (
    <div className="pizarra hidden bg-bg-raised lg:block">
      <div className="contenedor flex h-9 items-center justify-between gap-6 text-[13px] whitespace-nowrap">
        {/* Un solo renglón siempre: abajo de 1280 px se guardan el CCL y el riesgo país. */}
        <dl className="flex items-center gap-6 min-[1400px]:gap-8">
          <Item etiqueta="MEP">
            {pulso.mep ? (
              <>
                <Cifra valor={pulso.mep.valor} animado compuesta={false} className="font-medium text-text" claseDecimales="text-text" />
                {pulso.mep.ultimoDato ? <span className="text-text-3">{textoUltimoDato(pulso.mep.ultimoDato)}</span> : <Delta valor={pulso.mep.variacion} />}
              </>
            ) : (
              <span className="text-text-3">—</span>
            )}
          </Item>
          <Item etiqueta="Oficial">
            {pulso.oficial ? <Cifra valor={pulso.oficial.valor} animado compuesta={false} className="font-medium text-text" claseDecimales="text-text" /> : <span className="text-text-3">—</span>}
          </Item>
          {pulso.ccl && (
            <Item etiqueta="CCL" className="hidden xl:flex">
              <Cifra valor={pulso.ccl.valor} animado compuesta={false} className="font-medium text-text" claseDecimales="text-text" />
              <Delta valor={pulso.ccl.variacion} />
            </Item>
          )}
          {pulso.blue && (
            <Item etiqueta="Blue">
              <Cifra valor={pulso.blue.valor} animado compuesta={false} className="font-medium text-text" claseDecimales="text-text" />
              <Delta valor={pulso.blue.variacion} />
            </Item>
          )}
          <Item etiqueta="Riesgo país" className="hidden xl:flex">
            {pulso.riesgoPais ? (
              <>
                <span className="tabular font-medium text-text">{pulso.riesgoPais.valor}</span>
                <Delta valor={pulso.riesgoPais.variacion} />
              </>
            ) : (
              <span className="text-text-3">—</span>
            )}
          </Item>
          <Item etiqueta="Mejor tasa sin plazo">
            {pulso.mejorTasa ? (
              <span className="tabular font-medium text-text">
                {porcentaje(pulso.mejorTasa.tna, 1)} <span className="font-normal text-text-3">TNA</span>
              </span>
            ) : (
              <span className="text-text-3">—</span>
            )}
          </Item>
        </dl>
        <p className="flex items-center gap-2 text-text-3">
          <PuntoVivo estado={pulso.mercadoAbierto ? "live" : "close"} />
          {pulso.mercadoAbierto ? "Mercado abierto" : "Mercado cerrado"}
        </p>
      </div>
    </div>
  );
}

function Item({ etiqueta, className, children }: { etiqueta: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <dt className="text-text-3">{etiqueta}</dt>
      <dd className="flex items-center gap-2">{children}</dd>
    </div>
  );
}
