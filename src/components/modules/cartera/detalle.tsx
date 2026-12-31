"use client";

import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { esCuenta, type Activo, type PosicionValuada } from "@/lib/calculos/cartera";
import { leerNotaTenencia } from "@/lib/cartera/brokers/balanz";
import type { Resultado } from "@/lib/cartera/resultado";
import { delta, dinero, fechaCorta, porcentaje } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CantidadYPrecio, HoySon, MOV, QuePaso, type FilaMovimiento } from "./movimientos";
import { cantidadLegible, importe, precioUnitario, tono, type Unidad } from "./partes";
import { useSaldos } from "./saldos";

const TIPO: Record<Activo["tipo"], string> = {
  billetera: "Billetera o cuenta",
  plazo_fijo: "Plazo fijo",
  fci: "Fondo",
  lecap: "Letra del Tesoro",
  bono: "Bono",
  on: "Obligación negociable",
  cedear: "CEDEAR",
  accion: "Acción",
  cripto: "Cripto",
  efectivo_usd: "Dólares",
};

const PAGASTE: Record<FilaMovimiento["mov"]["tipo"], string> = { compra: "Pagaste", deposito: "Pusiste", venta: "Cobraste", retiro: "Sacaste", cupon: "Cobraste", dividendo: "Cobraste", interes: "Cobraste" };

/**
 * Un activo por dentro: cuánto tenés, a cuánto lo pagaste, cuánto vale y cuánto ganás; abajo, cada compra y cada venta
 * con su día, su precio y lo que pasó desde entonces.
 */
export function DetalleActivo({
  activo,
  posicion,
  resultado,
  peso,
  filas,
  unidad,
  onCerrar,
  onBorrar,
  onCargar,
  alSubirArchivo,
}: {
  activo: Activo | null;
  /** Null si ya no lo tenés (lo vendiste todo). */
  posicion: PosicionValuada | null;
  resultado: Resultado | null;
  /** Qué parte de la cartera es (fracción). */
  peso: number;
  filas: FilaMovimiento[];
  unidad: Unidad;
  onCerrar: () => void;
  /** Sin esto (la cartera de ejemplo), los movimientos no se borran. */
  onBorrar?: (id: string) => Promise<void>;
  onCargar?: () => void;
  alSubirArchivo?: () => void;
}) {
  return (
    <Sheet abierto={activo !== null} onCambio={(v) => !v && onCerrar()} titulo={activo?.nombre ?? ""} descripcion={activo ? [activo.ticker, TIPO[activo.tipo]].filter(Boolean).join(" · ") : undefined} ancho={520}>
      {activo && (
        <div className="flex flex-col gap-8 pt-2" data-testid="detalle-activo">
          {posicion && resultado ? <Numeros p={posicion} r={resultado} peso={peso} unidad={unidad} /> : <p className="text-bajada-chica">Ya no tenés {activo.nombre}: vendiste todo.</p>}
          <section aria-labelledby="titulo-tus-movimientos" className="flex flex-col gap-3">
            <h3 id="titulo-tus-movimientos" className="font-display text-[19px] font-semibold tracking-[-0.01em]">
              {filas.length === 1 ? "Tu movimiento" : `Tus ${filas.length} movimientos`}
            </h3>
            <ul className="border-t border-border">
              {filas.map((f) => (
                <Movimiento key={f.mov.id} fila={f} onBorrar={onBorrar} alSubirArchivo={alSubirArchivo} />
              ))}
            </ul>
          </section>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {onCargar && (
              <Button variante="secundario" tamano="sm" onClick={onCargar}>
                <Plus />
                Cargar otro movimiento
              </Button>
            )}
            {activo.ticker && (
              <Link href={`/activo/${encodeURIComponent(activo.ticker)}`} className="inline-flex min-h-11 items-center gap-1 text-chico font-medium text-accent hover:underline">
                Ver la ficha de {activo.ticker}
                <ArrowUpRight aria-hidden className="size-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Numeros({ p, r, peso, unidad }: { p: PosicionValuada; r: Resultado; peso: number; unidad: Unidad }) {
  const { oculto, m } = useSaldos();
  const cuenta = esCuenta(p.activo.tipo);
  const g = r.ganancia?.toNumber() ?? null;
  const enSuMoneda = p.activo.moneda !== unidad && !cuenta && p.precio && p.costoPromedio.gt(0) ? p.precio.div(p.costoPromedio).minus(1).toNumber() : null;
  const datos: [string, string][] = [
    ...(cuenta ? (p.activo.tna ? [["Te paga", `${porcentaje(p.activo.tna, 1)} TNA`] as [string, string]] : []) : ([["Tenés", cantidadLegible(p.cantidad, p.activo, oculto)], ["Pagaste, en promedio", m(precioUnitario(p.costoPromedio, p.activo))]] as [string, string][])),
    ...(p.precio && !cuenta ? [["Precio de hoy", precioUnitario(p.precio, p.activo)] as [string, string]] : []),
    ["Te costó", r.costo ? m(importe(r.costo.toNumber(), unidad)) : "—"],
    ...(p.activo.vencimiento ? [["Vence", fechaCorta(p.activo.vencimiento, true)] as [string, string]] : []),
    ...(!cuenta && p.ingresos.gt(0) ? [["Ya cobraste", m(dinero(p.ingresos.toNumber(), p.activo.moneda))] as [string, string]] : []),
    ["Es de tu cartera", `el ${porcentaje(peso, 1)}`],
  ];
  return (
    <section aria-label="Cuánto vale" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <p className="text-chico text-text-2">Vale hoy</p>
        <p className="tabular text-cifra">{m(importe(r.valor.toNumber(), unidad))}</p>
        {p.sinPrecio ? (
          <p className="text-chico text-warn">No tenemos el precio de hoy: mostramos lo que te costó.</p>
        ) : g !== null ? (
          <p className={cn("tabular text-[16px] font-semibold", tono(g))}>
            {g < 0 ? "Perdés" : "Ganás"} {m(importe(Math.abs(g), unidad))} {r.variacion && `(${delta(r.variacion)})`}
          </p>
        ) : (
          <p className="text-chico text-text-2">No tenemos el dólar MEP del día en que lo compraste: miralo en {unidad === "ARS" ? "dólares" : "pesos"} para ver cuánto ganás.</p>
        )}
        {/* Un bono puede ganar en pesos y perder en dólares: se dice, para que los precios de abajo no confundan. */}
        {enSuMoneda !== null && (
          <p className="text-chico text-text-2">
            Mirado en {p.activo.moneda === "USD" ? "dólares" : "pesos"}, {delta(enSuMoneda)}.{r.dolar && ` En ${unidad === "ARS" ? "pesos" : "dólares"} ${g! < 0 ? "perdés" : "ganás"} por la ${r.dolar} del dólar.`}
          </p>
        )}
        {enSuMoneda === null && r.dolar && <p className="text-chico text-text-2">Es por la {r.dolar} del dólar.</p>}
      </div>
      <dl className="border-t border-border">
        {datos.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-border py-2.5">
            <dt className="text-[15px] text-text-2">{k}</dt>
            <dd className="tabular text-right text-[15px] font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Movimiento({ fila, onBorrar, alSubirArchivo }: { fila: FilaMovimiento; onBorrar?: (id: string) => Promise<void>; alSubirArchivo?: () => void }) {
  const { m } = useSaldos();
  const { mov, activo } = fila;
  const [seguro, setSeguro] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const tenencia = leerNotaTenencia(mov.nota);
  const comision = Number(mov.comision ?? 0);
  return (
    <li className="flex flex-col gap-2 border-b border-border py-3.5" data-testid="movimiento">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">
            {MOV[mov.tipo]}
            {tenencia && " al precio promedio"}
          </p>
          <p className="tabular text-chico text-text-2">{fechaCorta(mov.fecha, true)}</p>
          <p className="tabular text-chico text-text-2">
            <CantidadYPrecio fila={{ ...fila, promedio: false }} />
          </p>
          <HoySon fila={fila} />
        </div>
        <div className="shrink-0 text-right">
          <p className="tabular text-[15px] font-semibold whitespace-nowrap">
            <span className="font-normal text-text-2">{PAGASTE[mov.tipo]}</span> {m(dinero(fila.total, activo.moneda))}
          </p>
          <p className="text-chico">
            <QuePaso fila={fila} />
            {fila.desde !== null && !fila.venta && <span className="text-text-2"> desde entonces</span>}
          </p>
          {comision > 0 && <p className="tabular text-chico text-text-2">{m(importe(comision, activo.moneda))} de comisión</p>}
        </div>
      </div>
      {tenencia && (
        <p className="text-chico text-text-2">
          Sale de {tenencia.origen === "Balanz" ? "tu tenencia de Balanz" : "tu foto"} del {fechaCorta(tenencia.fecha, true)}, que no dice cada compra.{" "}
          {alSubirArchivo && (
            <button type="button" onClick={alSubirArchivo} className="font-medium text-accent hover:underline">
              Subí el archivo de movimientos para verlas
            </button>
          )}
        </p>
      )}
      {onBorrar && (
        <div className="flex min-h-8 items-center gap-4 text-chico">
          {seguro ? (
            <>
              <span className="text-text-2">¿Lo borramos?</span>
              <button
                type="button"
                disabled={borrando}
                onClick={async () => {
                  setBorrando(true);
                  await onBorrar(mov.id).catch(() => setBorrando(false));
                }}
                className="relative font-medium text-loss after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline"
              >
                {borrando ? "Borrando…" : "Sí, borrar"}
              </button>
              <button type="button" onClick={() => setSeguro(false)} className="relative font-medium text-text after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline">
                No
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setSeguro(true)} className="relative text-text-3 after:absolute after:-inset-x-2 after:-inset-y-3 hover:text-loss" aria-label={`Borrar ${MOV[mov.tipo].toLowerCase()} del ${fechaCorta(mov.fecha, true)}`}>
              Borrar
            </button>
          )}
        </div>
      )}
    </li>
  );
}
