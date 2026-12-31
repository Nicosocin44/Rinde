"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Movimiento } from "@/lib/calculos/cartera";
import { sumarDias } from "@/lib/calculos/fechas";
import { leerNotaTenencia, primeraCompraSubida } from "@/lib/cartera/brokers/balanz";
import { fechaCorta } from "@/lib/format";
import type { FilaMovimiento } from "./movimientos";

/**
 * Lo que sale de una tenencia y se cuenta desde el mismo día.
 * - `seCambia`: se le puede corregir la fecha. No, si se cuenta desde el día de la foto (va al precio de ese día, no a lo
 *   que se pagó) ni si va en dólares (si la foto estaba en pesos, su precio salió del dólar de la fecha elegida).
 * - `hasta`: el día anterior a la foto, lo último que se puede elegir.
 */
type Grupo = { fecha: string; hasta: string; nombres: string[]; movimientos: Movimiento[]; seCambia: boolean; desdeLaFoto: boolean; enDolares: boolean };

function agrupar(filas: FilaMovimiento[]): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const { mov, activo } of filas) {
    const tenencia = leerNotaTenencia(mov.nota);
    if (!tenencia) continue;
    const antes = mov.fecha < tenencia.fecha;
    const enDolares = antes && activo.moneda === "USD";
    const desdeLaFoto = !antes && tenencia.origen === "tu captura";
    const hasta = sumarDias(tenencia.fecha, -1);
    const clave = [mov.fecha, antes, enDolares, desdeLaFoto].join("|");
    const g = grupos.get(clave) ?? { fecha: mov.fecha, hasta, nombres: [], movimientos: [], seCambia: antes && !enDolares, desdeLaFoto, enDolares };
    grupos.set(clave, { ...g, hasta: g.hasta < hasta ? g.hasta : hasta, nombres: [...new Set([...g.nombres, activo.ticker ?? activo.nombre])].sort((a, b) => a.localeCompare(b)), movimientos: [...g.movimientos, mov] });
  }
  return [...grupos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

const cuales = (nombres: string[]) => (nombres.length > 3 ? `${nombres.length} activos` : new Intl.ListFormat("es").format(nombres));

function Enlace({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="relative font-medium whitespace-nowrap text-accent after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline disabled:opacity-50">
      {children}
    </button>
  );
}

/**
 * De una foto (o del Excel de tenencias) sale una sola compra por activo, al precio promedio. Lo dice en una línea, con lo
 * que se puede hacer: corregir desde qué día se cuenta (de ahí arranca el gráfico) o cargar cada compra.
 */
export function AvisoPromedio({ filas, alCargarCompras, onCambiar }: { filas: FilaMovimiento[]; alCargarCompras: () => void; onCambiar?: (movimientos: Movimiento[]) => Promise<void> }) {
  const grupos = agrupar(filas);
  const primera = primeraCompraSubida(filas.map((f) => f.mov));
  /** Su primera compra según los movimientos que subió, si este grupo se cuenta desde antes: se ofrece de un toque. */
  const sugerida = (g: Grupo) => (g.seCambia && primera && primera > g.fecha && primera <= g.hasta ? primera : null);
  const [verFechas, setVerFechas] = useState(() => grupos.some(sugerida));
  if (!grupos.length) return null;

  const cargar = <Enlace onClick={alCargarCompras}>Cargar cada compra</Enlace>;
  const unico = grupos.length === 1 ? grupos[0]! : null;
  const total = new Set(grupos.flatMap((g) => g.nombres)).size;
  return (
    <div className="flex flex-col gap-3 rounded-(--radius-control) bg-surface-2 px-4 py-3.5 text-chico text-text-2" data-testid="faltan-compras">
      {unico ? (
        <GrupoVista key={unico.fecha} grupo={unico} sugerida={sugerida(unico)} onCambiar={onCambiar} completo>
          {cargar}
        </GrupoVista>
      ) : (
        <>
          <Renglon texto={`${total} ${total === 1 ? "activo está cargado" : "activos están cargados"} como una sola compra, sin el detalle de cada una.`}>
            <Enlace onClick={() => setVerFechas(!verFechas)}>{verFechas ? "Ocultar las fechas" : "Ver las fechas"}</Enlace>
            {cargar}
          </Renglon>
          {verFechas && (
            <ul className="flex flex-col gap-3 border-t border-border pt-3">
              {grupos.map((g) => (
                <li key={[g.fecha, g.seCambia, g.desdeLaFoto].join("|")}>
                  <GrupoVista grupo={g} sugerida={sugerida(g)} onCambiar={onCambiar} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {(unico || verFechas) && grupos.some((g) => g.enDolares) && <p>Los bonos y las cripto van al dólar de ese día. Para cambiarles la fecha, borralos y subí la foto de nuevo.</p>}
    </div>
  );
}

function Renglon({ texto, children }: { texto: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <p>{texto}</p>
      <div className="flex shrink-0 flex-wrap gap-x-6 gap-y-3 empty:hidden">{children}</div>
    </div>
  );
}

/** `completo`: la frase entera, cuando es lo único que hay para decir. En la lista alcanza con cuáles y desde cuándo. */
function GrupoVista({ grupo, sugerida, onCambiar, completo, children }: { grupo: Grupo; sugerida: string | null; onCambiar?: (movimientos: Movimiento[]) => Promise<void>; completo?: boolean; children?: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [fecha, setFecha] = useState(grupo.fecha);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(false);
  const varios = grupo.nombres.length > 1;
  const valida = fecha >= "1990-01-01" && fecha <= grupo.hasta;
  const dia = <span className="tabular font-semibold text-text">{fechaCorta(grupo.fecha, true)}</span>;

  const guardar = async (fecha: string) => {
    if (!onCambiar) return;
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
    <div className="flex flex-col gap-3">
      <Renglon
        texto={
          <>
            {cuales(grupo.nombres)}
            {grupo.desdeLaFoto ? (
              <>
                {varios ? " se cuentan" : " se cuenta"} desde el día de la foto, el {dia}
              </>
            ) : completo ? (
              <>
                {varios ? " están cargados con el precio promedio, como si los hubieras comprado" : " está cargado con el precio promedio, como si lo hubieras comprado"} de una sola vez, el {dia}
              </>
            ) : (
              <>, desde el {dia}</>
            )}
            {sugerida && `. La primera compra que subiste es del ${fechaCorta(sugerida, true)}`}.
          </>
        }
      >
        {onCambiar && !abierto && sugerida && (
          <Enlace onClick={() => void guardar(sugerida)} disabled={guardando}>
            {guardando ? "Guardando…" : `Contar desde el ${fechaCorta(sugerida, true)}`}
          </Enlace>
        )}
        {onCambiar && grupo.seCambia && !abierto && <Enlace onClick={() => setAbierto(true)}>Cambiar la fecha</Enlace>}
        {children}
      </Renglon>
      {abierto && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (valida) void guardar(fecha);
          }}
        >
          <label className="flex flex-col gap-1.5">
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
        <p role="alert" className="text-loss">
          No pudimos guardar la fecha. Probá de nuevo en un minuto.
        </p>
      )}
    </div>
  );
}
