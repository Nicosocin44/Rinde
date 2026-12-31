"use client";

import { format, parseISO, subMonths } from "date-fns";
import { useState } from "react";
import { hoyAR } from "@/lib/calculos/fechas";
import type { Desde } from "@/lib/cartera/fotos/tenencia";
import { cn } from "@/lib/cn";
import { fechaCorta } from "@/lib/format";

/** Respuestas de un toque: nadie se acuerda del día exacto. */
const HACE = [
  { meses: 3, texto: "Hace 3 meses" },
  { meses: 6, texto: "Hace 6 meses" },
  { meses: 12, texto: "Hace 1 año" },
  { meses: 24, texto: "Hace 2 años" },
];
const haceMeses = (meses: number) => format(subMonths(parseISO(hoyAR()), meses), "yyyy-MM-dd");

/** Una fecha a medio escribir ("0002-03-01") todavía no es una respuesta. */
const valida = (f: string) => f >= "1990-01-01" && f <= hoyAR();

/**
 * Una foto de la tenencia dice cuánto se pagó por cada posición, pero no cuándo. Sin la fecha, la cartera diría que toda
 * la ganancia fue en un día: por eso se pregunta y no se supone. Si no se acuerda, se cuentan desde hoy al precio de hoy.
 *
 * `primera`: su primera compra, si ya subió los movimientos. Viene elegida, y se puede cambiar.
 */
export function DesdeCuando({ valor, onCambio, primera }: { valor: Desde | null; onCambio: (d: Desde | null) => void; primera?: string | null }) {
  const [fecha, setFecha] = useState(valor?.tipo === "fecha" ? valor.fecha : "");
  const elegir = (f: string) => {
    setFecha(f);
    onCambio(valida(f) ? { tipo: "fecha", fecha: f } : null);
  };
  const boton = (elegido: boolean) => cn("presionable inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-medium transition-colors", elegido ? "border-inverse bg-inverse text-on-inverse" : "border-border-strong bg-surface hover:border-text-3");
  return (
    <div role="group" aria-labelledby="desde-titulo" aria-describedby="desde-detalle" className="flex flex-col gap-4 rounded-(--radius-card) bg-surface-2 p-4 sm:p-5" data-testid="desde-cuando">
      <div className="flex flex-col gap-1">
        <p id="desde-titulo" className="font-display text-[18px] leading-6 font-semibold tracking-[-0.01em]">
          ¿Desde cuándo tenés todo esto?
        </p>
        <p id="desde-detalle" className="text-chico text-text-2">
          La foto no dice cuándo compraste. Poné el día de tu primera compra, aunque sea aproximado: desde ahí arranca el gráfico.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {primera && (
          <button type="button" aria-pressed={valor?.tipo === "fecha" && fecha === primera} onClick={() => elegir(primera)} className={boton(valor?.tipo === "fecha" && fecha === primera)}>
            Desde mi primera compra: {fechaCorta(primera, true)}
          </button>
        )}
        {HACE.map(({ meses, texto }) => {
          const f = haceMeses(meses);
          const elegido = valor?.tipo === "fecha" && fecha === f;
          return (
            <button key={meses} type="button" aria-pressed={elegido} onClick={() => elegir(f)} className={boton(elegido)}>
              {texto}
            </button>
          );
        })}
      </div>
      <label className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px]">
        O desde el
        <input
          type="date"
          aria-label="Desde qué día lo tenés"
          value={fecha}
          min="1990-01-01"
          max={hoyAR()}
          onChange={(e) => elegir(e.target.value)}
          className="h-11 rounded-(--radius-control) border border-border-strong bg-surface px-3.5 text-[16px] outline-none focus:border-accent"
        />
      </label>
      <div className="flex flex-col items-start gap-2 border-t border-border pt-4">
        <button
          type="button"
          aria-pressed={valor?.tipo === "hoy"}
          onClick={() => {
            setFecha("");
            onCambio({ tipo: "hoy" });
          }}
          className={boton(valor?.tipo === "hoy")}
        >
          No me acuerdo: contalo desde hoy
        </button>
        <p className="text-chico text-text-2">Arranca con el precio de hoy. Lo que ganaste hasta ahora no se ve.</p>
      </div>
    </div>
  );
}
