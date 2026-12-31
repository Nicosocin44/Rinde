"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Movimiento } from "@/lib/calculos/cartera";
import { sumarDias } from "@/lib/calculos/fechas";
import { leerNotaTenencia, primeraCompraSubida } from "@/lib/cartera/brokers/balanz";
import { fechaCorta } from "@/lib/format";
import type { FilaMovimiento } from "./movimientos";

/** Lo cargado con una foto que se cuenta desde el mismo día. `hasta`: el día anterior a la foto, lo último que se puede elegir. */
type Grupo = { fecha: string; hasta: string; nombres: string[]; movimientos: Movimiento[] };

/**
 * Las compras que salen de una tenencia, por el día desde el que se cuentan. Quedan afuera las que se cuentan desde el día
 * de la foto (van al precio de ese día, no a lo que se pagó) y, en `enDolares`, los bonos y las cripto: si la foto estaba
 * en pesos, su precio salió del dólar de la fecha elegida.
 */
function agrupar(filas: FilaMovimiento[]): { grupos: Grupo[]; enDolares: number } {
  const grupos = new Map<string, Grupo>();
  let enDolares = 0;
  for (const { mov, activo } of filas) {
    const dia = leerNotaTenencia(mov.nota)?.fecha;
    if (!dia || mov.fecha >= dia) continue;
    if (activo.moneda === "USD") {
      enDolares++;
      continue;
    }
    const g = grupos.get(mov.fecha) ?? { fecha: mov.fecha, hasta: sumarDias(dia, -1), nombres: [], movimientos: [] };
    const hasta = sumarDias(dia, -1);
    grupos.set(mov.fecha, { ...g, hasta: g.hasta < hasta ? g.hasta : hasta, nombres: [...new Set([...g.nombres, activo.ticker ?? activo.nombre])], movimientos: [...g.movimientos, mov] });
  }
  return { grupos: [...grupos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)), enDolares };
}

/** Desde qué día se cuenta lo que se cargó con una foto, para corregirlo: de ahí sale dónde arranca el gráfico. */
export function FechaDeLaFoto({ filas, onCambiar }: { filas: FilaMovimiento[]; onCambiar: (movimientos: Movimiento[]) => Promise<void> }) {
  const { grupos, enDolares } = agrupar(filas);
  if (!grupos.length) return null;
  const primera = primeraCompraSubida(filas.map((f) => f.mov));
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4" data-testid="fecha-foto">
      <ul className="flex flex-col gap-3">
        {grupos.map((g) => (
          <GrupoVista key={g.fecha} grupo={g} primera={primera} onCambiar={onCambiar} />
        ))}
      </ul>
      {enDolares > 0 && <p className="text-chico text-text-2">Los bonos y las cripto van al dólar de ese día. Para cambiarles la fecha, borralos y subí la foto de nuevo.</p>}
    </div>
  );
}

/** `primera`: su primera compra según los movimientos que subió. Si lo de la foto se cuenta desde antes, se ofrece de un toque. */
function GrupoVista({ grupo, primera, onCambiar }: { grupo: Grupo; primera: string | null; onCambiar: (movimientos: Movimiento[]) => Promise<void> }) {
  const [abierto, setAbierto] = useState(false);
  const [fecha, setFecha] = useState(grupo.fecha);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(false);
  const { nombres } = grupo;
  const cuales = nombres.length > 3 ? `${nombres.length} activos` : new Intl.ListFormat("es").format(nombres);
  const valida = fecha >= "1990-01-01" && fecha <= grupo.hasta;

  const desdeLaPrimera = primera && primera > grupo.fecha && primera <= grupo.hasta ? primera : null;

  const guardar = async (fecha: string) => {
    setGuardando(true);
    setError(false);
    try {
      await onCambiar(grupo.movimientos.map((m) => ({ ...m, fecha })));
      setAbierto(false);
    } catch {
      setError(true);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <li className="flex flex-col gap-3">
      <p className="text-chico text-text-2">
        Contamos {cuales} desde el <span className="tabular font-semibold text-text">{fechaCorta(grupo.fecha, true)}</span>
        {desdeLaPrimera && `, pero tu primera compra fue el ${fechaCorta(desdeLaPrimera, true)}`}.{" "}
        {!abierto && (
          <button type="button" onClick={() => setAbierto(true)} className="relative font-medium text-accent after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline">
            Cambiar la fecha
          </button>
        )}
      </p>
      {!abierto && desdeLaPrimera && (
        <Button variante="secundario" tamano="sm" className="self-start" disabled={guardando} onClick={() => void guardar(desdeLaPrimera)}>
          {guardando ? "Guardando…" : `Contar desde el ${fechaCorta(desdeLaPrimera, true)}`}
        </Button>
      )}
      {abierto && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (valida) void guardar(fecha);
          }}
        >
          <label className="flex flex-col gap-1.5 text-chico text-text-2">
            ¿Cuándo fue tu primera compra?
            <input
              type="date"
              value={fecha}
              min="1990-01-01"
              max={grupo.hasta}
              onChange={(e) => setFecha(e.target.value)}
              className="h-12 rounded-(--radius-control) border border-border-strong bg-surface px-3.5 text-[16px] text-text outline-none focus:border-accent"
            />
          </label>
          <Button type="submit" variante="primario" disabled={!valida || guardando || fecha === grupo.fecha}>
            {guardando ? "Guardando…" : "Guardar"}
          </Button>
          <Button type="button" variante="fantasma" disabled={guardando} onClick={() => setAbierto(false)}>
            Cancelar
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-chico text-loss">
          No pudimos guardar la fecha. Probá de nuevo en un minuto.
        </p>
      )}
    </li>
  );
}
