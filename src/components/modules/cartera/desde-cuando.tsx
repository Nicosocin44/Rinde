"use client";

import { useState } from "react";
import { hoyAR } from "@/lib/calculos/fechas";
import type { Desde } from "@/lib/cartera/fotos/tenencia";

/** Una fecha a medio escribir ("0002-03-01") todavía no es una respuesta. */
const valida = (f: string) => f >= "1990-01-01" && f <= hoyAR();

/**
 * Una captura de tenencia dice cuánto se pagó por cada posición, pero no cuándo. Sin la fecha, la cartera diría que toda
 * la ganancia fue en un día: por eso se pregunta y no se supone. Si no se acuerda, se cuentan desde hoy al precio de hoy.
 */
export function DesdeCuando({ valor, onCambio }: { valor: Desde | null; onCambio: (d: Desde | null) => void }) {
  const [modo, setModo] = useState(valor?.tipo ?? null);
  const [fecha, setFecha] = useState(valor?.tipo === "fecha" ? valor.fecha : "");
  const elegirFecha = (f: string) => {
    setModo("fecha");
    setFecha(f);
    onCambio(valida(f) ? { tipo: "fecha", fecha: f } : null);
  };
  return (
    <div role="radiogroup" aria-labelledby="desde-titulo" aria-describedby="desde-detalle" className="flex flex-col gap-3 rounded-(--radius-card) bg-surface-2 p-4" data-testid="desde-cuando">
      <div className="flex flex-col gap-1">
        <p id="desde-titulo" className="text-[15px] font-medium">
          ¿Desde cuándo tenés estas posiciones?
        </p>
        <p id="desde-detalle" className="text-chico text-text-2">
          La captura dice cuánto pagaste, pero no cuándo. Con la fecha comparamos tu ganancia con la inflación y el plazo fijo. Si compraste de a poco, poné una del medio.
        </p>
      </div>
      <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="radio" name="desde" checked={modo === "fecha"} onChange={() => elegirFecha(fecha)} className="size-4 shrink-0 accent-(--color-accent)" />
          Más o menos desde el
        </label>
        <input
          type="date"
          aria-label="Desde qué día las tenés"
          value={fecha}
          min="1990-01-01"
          max={hoyAR()}
          onChange={(e) => elegirFecha(e.target.value)}
          onClick={() => modo !== "fecha" && elegirFecha(fecha)}
          className="h-11 rounded-(--radius-control) border border-border-strong bg-surface px-3.5 text-[16px] outline-none focus:border-accent"
        />
      </div>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[15px]">
        <input
          type="radio"
          name="desde"
          checked={modo === "hoy"}
          onChange={() => {
            setModo("hoy");
            onCambio({ tipo: "hoy" });
          }}
          className="mt-1 size-4 shrink-0 accent-(--color-accent)"
        />
        <span className="flex flex-col">
          No me acuerdo: contalas desde hoy
          <span className="text-chico text-text-2">Arrancan con el precio de hoy. Lo que ganaste hasta ahora no se ve.</span>
        </span>
      </label>
    </div>
  );
}
