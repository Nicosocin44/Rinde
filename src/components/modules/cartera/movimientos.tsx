"use client";

import { FileUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Delta } from "@/components/ui/delta";
import { esCuenta, type Activo, type Movimiento, type TipoMovimiento } from "@/lib/calculos/cartera";
import { d } from "@/lib/calculos/decimal";
import { leerNotaTenencia } from "@/lib/cartera/brokers/balanz";
import { textoDivisiones, type Cambio } from "@/lib/cartera/divisiones";
import type { DatosCartera } from "@/lib/cartera/repositorio";
import { desdeLaCompra, mepDe, resultadoDeVentas, totalMovimiento } from "@/lib/cartera/resultado";
import type { AnalisisCartera } from "@/lib/cartera/valuacion";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { dinero, fechaCorta, MASCARA, mesLargo, numero } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FechaDeLaFoto } from "./fecha-foto";
import { LogoActivo, precioUnitario, type Unidad } from "./partes";
import { useSaldos } from "./saldos";

export const MOV: Record<TipoMovimiento, string> = { compra: "Compra", venta: "Venta", deposito: "Depósito", retiro: "Retiro", cupon: "Cupón", dividendo: "Dividendo", interes: "Interés" };

/** Cuántos se muestran de entrada, y cuántos más cada vez que se piden. */
const DE_A = 40;

const esCobro = (m: Movimiento) => m.tipo === "cupon" || m.tipo === "dividendo" || m.tipo === "interes";

export type FilaMovimiento = { mov: Movimiento; activo: Activo; total: number; desde: number | null; venta: { ganancia: number; variacion: number | null } | null; promedio: boolean; cambio: Cambio | null };

/**
 * Los movimientos con todo lo que se muestra de cada uno, del más nuevo al más viejo. Se listan como se cargaron; lo que
 * pasó desde entonces se calcula con las cantidades de hoy (`alDia`).
 */
export function useFilas(datos: DatosCartera, alDia: DatosCartera, cambios: Map<string, Cambio>, precios: PreciosCartera, analisis: AnalisisCartera, unidad: Unidad): FilaMovimiento[] {
  return useMemo(() => {
    const activos = new Map(datos.activos.map((a) => [a.id, a]));
    const mepEn = mepDe(precios.mepDiario);
    const ventas = resultadoDeVentas(alDia.movimientos, alDia.activos);
    const deHoy = new Map(alDia.movimientos.map((x) => [x.id, x]));
    return datos.movimientos
      .flatMap((mov): FilaMovimiento[] => {
        const activo = activos.get(mov.activoId);
        if (!activo) return [];
        const hoy = precios.actuales[activo.id]?.precio;
        const v = ventas.get(mov.id);
        return [
          {
            mov,
            activo,
            total: totalMovimiento(mov, activo).toNumber(),
            desde: desdeLaCompra(deHoy.get(mov.id) ?? mov, activo, hoy ? d(hoy) : null, unidad, mepEn, analisis.mep)?.toNumber() ?? null,
            venta: v ? { ganancia: v.ganancia.toNumber(), variacion: v.variacion?.toNumber() ?? null } : null,
            promedio: leerNotaTenencia(mov.nota) !== null,
            cambio: cambios.get(mov.id) ?? null,
          },
        ];
      })
      .sort((a, b) => b.mov.fecha.localeCompare(a.mov.fecha));
  }, [datos, alDia, cambios, precios, analisis, unidad]);
}

/** "20 a $ 19.580 c/u". Las cuentas y los cobros no tienen precio: alcanza con el importe. */
export function CantidadYPrecio({ fila }: { fila: FilaMovimiento }) {
  const { oculto, m } = useSaldos();
  const { mov, activo } = fila;
  if (esCuenta(activo.tipo) || esCobro(mov)) return null;
  return (
    <>
      {oculto ? MASCARA : numero(Number(mov.cantidad), 6, 0)} a {m(precioUnitario(Number(mov.precio), activo))}
      {fila.promedio && " (promedio)"}
    </>
  );
}

/** "Hoy son 100: cada una pasó a ser 10 el 3 ago 2026", si el papel se dividió después de ese movimiento. */
export function HoySon({ fila, corto }: { fila: FilaMovimiento; corto?: boolean }) {
  const { oculto } = useSaldos();
  if (!fila.cambio) return null;
  const cantidad = oculto ? MASCARA : numero(Number(fila.cambio.cantidad), 2, 0);
  return (
    <span className="tabular block text-chico text-text-2" data-testid="hoy-son">
      {fila.mov.tipo === "venta" ? "Serían" : "Hoy son"} {cantidad}
      {fila.mov.tipo === "venta" && " de hoy"}
      {!corto && `: ${textoDivisiones(fila.cambio.divisiones)}.`}
    </span>
  );
}

/** Qué pasó después: cuánto cambió desde esa compra, o cuánto dejó esa venta. */
export function QuePaso({ fila }: { fila: FilaMovimiento }) {
  const { m } = useSaldos();
  if (fila.venta) {
    const { ganancia } = fila.venta;
    return (
      <span className={cn("tabular whitespace-nowrap", ganancia >= 0 ? "text-gain" : "text-loss")}>
        {ganancia >= 0 ? "Ganaste " : "Perdiste "}
        {m(dinero(Math.abs(ganancia), fila.activo.moneda))}
      </span>
    );
  }
  return fila.desde !== null ? <Delta valor={fila.desde} /> : null;
}

const COLUMNAS = "lg:grid-cols-[64px_minmax(0,1.1fr)_minmax(0,1.2fr)_128px_132px]";

/** Todas las compras, ventas y cobros, por mes: qué día fue, a qué precio y cuánto se pagó. */
export function Movimientos({
  filas,
  unidad,
  onElegir,
  alSubirArchivo,
  alCambiarFecha,
}: {
  filas: FilaMovimiento[];
  unidad: Unidad;
  onElegir: (activoId: string) => void;
  alSubirArchivo?: () => void;
  alCambiarFecha?: (movimientos: Movimiento[]) => Promise<void>;
}) {
  const { m } = useSaldos();
  const [activoId, setActivoId] = useState("");
  const [cuantos, setCuantos] = useState(DE_A);
  const activos = useMemo(() => [...new Map(filas.map((f) => [f.activo.id, f.activo])).values()].sort((a, b) => a.nombre.localeCompare(b.nombre)), [filas]);
  // Si se borró el último movimiento del activo elegido, vuelven a verse todos.
  const elegido = activos.some((a) => a.id === activoId) ? activoId : "";
  const propias = elegido ? filas.filter((f) => f.activo.id === elegido) : filas;
  const promedios = new Set(filas.filter((f) => f.promedio).map((f) => f.activo.id)).size;

  const meses: { mes: string; filas: FilaMovimiento[] }[] = [];
  for (const f of propias.slice(0, cuantos)) {
    const mes = f.mov.fecha.slice(0, 7);
    if (meses.at(-1)?.mes !== mes) meses.push({ mes, filas: [] });
    meses.at(-1)!.filas.push(f);
  }

  return (
    <section aria-label="Movimientos" className="flex min-w-0 flex-col gap-6">
      {promedios > 0 && alSubirArchivo && (
        <div className="flex flex-col gap-4 rounded-(--radius-card) bg-surface-2 p-5" data-testid="faltan-compras">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p className="text-chico text-text-2">
              <span className="block text-[15px] font-semibold text-text">
                {promedios === 1 ? "De 1 activo sabemos cuánto pagaste en promedio, pero no cada compra." : `De ${promedios} activos sabemos cuánto pagaste en promedio, pero no cada compra.`}
              </span>
              Subí el archivo de movimientos de tu broker y ves qué día compraste y a qué precio.
            </p>
            <Button variante="primario" tamano="sm" onClick={alSubirArchivo}>
              <FileUp />
              Subir el archivo
            </Button>
          </div>
          {alCambiarFecha && <FechaDeLaFoto filas={filas} onCambiar={alCambiarFecha} />}
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="max-w-xl text-chico text-text-2">Lo que pagaste o cobraste, con la comisión. El porcentaje es cuánto cambió desde esa compra, en {unidad === "USD" ? "dólares" : "pesos"}.</p>
        {activos.length > 1 && (
          <select
            aria-label="Qué activo ver"
            value={elegido}
            onChange={(e) => {
              setActivoId(e.target.value);
              setCuantos(DE_A);
            }}
            className="h-11 w-full shrink-0 rounded-(--radius-control) border border-border-strong bg-surface px-3 text-[16px] sm:w-56 sm:text-[15px]"
          >
            <option value="">Todos los activos</option>
            {activos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
        )}
      </div>

      <div data-testid="movimientos">
        <div aria-hidden className={cn("mb-4 hidden gap-x-4 text-label lg:grid", COLUMNAS)}>
          <span>Fecha</span>
          <span>Activo</span>
          <span>Movimiento</span>
          <span className="text-right">Pagaste o cobraste</span>
          <span className="text-right">Desde entonces</span>
        </div>
        {meses.map(({ mes, filas: delMes }) => (
          <div key={mes} className="mb-6 last:mb-0">
            <h3 className="border-b border-border pb-2 text-[15px] font-semibold first-letter:uppercase">{mesLargo(`${mes}-01`)}</h3>
            <ul>
              {delMes.map((f) => (
                <li key={f.mov.id}>
                  <button
                    type="button"
                    onClick={() => onElegir(f.activo.id)}
                    className={cn("presionable grid w-full grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-border py-3.5 text-left lg:gap-x-4 lg:hover:bg-surface-2/60", COLUMNAS)}
                  >
                    <span className="hidden text-chico text-text-2 lg:block">{fechaCorta(f.mov.fecha, false)}</span>
                    <span className="contents lg:flex lg:min-w-0 lg:items-center lg:gap-3">
                      <LogoActivo activo={f.activo} />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">
                          <span className="lg:hidden">{MOV[f.mov.tipo]} · </span>
                          {f.activo.nombre}
                        </span>
                        <span className="block text-chico text-text-2 lg:hidden">
                          {fechaCorta(f.mov.fecha, false)}
                          <Aparte>
                            <CantidadYPrecio fila={f} />
                          </Aparte>
                          <HoySon fila={f} corto />
                        </span>
                        {f.activo.ticker && <span className="hidden text-chico text-text-2 lg:block">{f.activo.ticker}</span>}
                      </span>
                    </span>
                    <span className="tabular hidden min-w-0 text-[15px] lg:block">
                      {MOV[f.mov.tipo]} <span className="text-text-2">
                        <CantidadYPrecio fila={f} />
                      </span>
                      <HoySon fila={f} corto />
                    </span>
                    <span className="self-start text-right lg:self-center">
                      <span className="tabular block text-[15px] font-medium whitespace-nowrap">{m(dinero(f.total, f.activo.moneda))}</span>
                      <span className="block text-chico lg:hidden">
                        <QuePaso fila={f} />
                      </span>
                    </span>
                    <span className="hidden text-right text-chico lg:block">
                      <QuePaso fila={f} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {propias.length > cuantos && (
          <Button variante="secundario" tamano="sm" className="mt-2" onClick={() => setCuantos((n) => n + DE_A)}>
            Ver más ({propias.length - cuantos})
          </Button>
        )}
      </div>
    </section>
  );
}

/** " · 20 a $ 19.580", y nada si no hay qué poner. */
function Aparte({ children }: { children: React.ReactElement<{ fila: FilaMovimiento }> }) {
  const { mov, activo } = children.props.fila;
  if (esCuenta(activo.tipo) || esCobro(mov)) return null;
  return <> · {children}</>;
}
