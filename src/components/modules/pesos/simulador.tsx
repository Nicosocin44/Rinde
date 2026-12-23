"use client";

import { useEffect, useMemo, useState } from "react";
import { MoneyInput } from "@/components/ui/money-input";
import { ProviderMark } from "@/components/ui/provider-mark";
import { SegmentedControl } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { gananciaConTope } from "@/lib/calculos";
import type { OpcionPesos } from "@/lib/data/types";
import { delta, pesos, porcentaje } from "@/lib/format";
import { notaOpcion, opcionesParaElegir } from "@/lib/simulador";
import { cn } from "@/lib/cn";
import { TIPO_OPCION } from "./etiquetas";

type Escenario = "baja" | "rem" | "alta";

/** La flecha del desplegable (la misma que en las calculadoras). */
const FLECHA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2380868f' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

/**
 * Simulador: "pongo $X a N días" → la mejor opción de cada tipo lado a lado, más las que la persona elija (cualquier
 * billetera, banco, fondo, caución o letra), con escenarios de inflación (baja, REM, alta) y el resultado nominal y real.
 */
export function Simulador({ opciones, deApps = [], inflacionRem }: { opciones: OpcionPesos[]; deApps?: OpcionPesos[]; inflacionRem: number | null }) {
  const [monto, setMonto] = useState(1_000_000);
  const [dias, setDias] = useState(90);
  const [escenario, setEscenario] = useState<Escenario>("rem");
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [ultima, setUltima] = useState<string | null>(null);
  const base = inflacionRem ?? 0.02;
  const mensual = { baja: Math.max(0, base - 0.005), rem: base, alta: base + 0.01 }[escenario];
  const inflacionPeriodo = Math.pow(1 + mensual, dias / 30) - 1;
  // Para elegir: todas las opciones, más las apps que pagan con un fondo (Mercado Pago, Ualá…) como billeteras.
  // Las mejores de cada tipo siguen saliendo solo de `opciones`, como siempre.
  const todas = useMemo(() => [...opciones, ...deApps], [opciones, deApps]);
  const paraElegir = useMemo(() => opcionesParaElegir(todas), [todas]);

  // La que se acaba de elegir se lleva a la vista (en el celular, la lista está más abajo).
  useEffect(() => {
    if (ultima) document.getElementById(`sim-${ultima}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [ultima]);

  const elegir = (id: string) => {
    if (!id) return;
    setElegidas((e) => (e.includes(id) ? e : [...e, id]));
    setUltima(id);
  };

  const filas = useMemo(() => {
    const candidatas = opciones.filter((o) => !o.condicionEspecial);
    const mejorDe = (filtro: (o: OpcionPesos) => boolean) => candidatas.filter(filtro).sort((a, b) => b.tea - a.tea)[0] ?? null;
    const grupos: { titulo: string; o: OpcionPesos | null; nota?: string }[] = [
      { titulo: "Billetera o cuenta", o: mejorDe((o) => (o.tipo === "billetera" || o.tipo === "cuenta") && o.liquidez === "inmediata") },
      { titulo: "Fondo de dinero", o: mejorDe((o) => o.tipo === "fci") },
      {
        titulo: "Plazo fijo",
        o: mejorDe((o) => o.tipo === "plazo_fijo" && o.plazoDias !== null && o.plazoDias <= dias),
        nota: "renovándolo al mismo plazo",
      },
      { titulo: "Caución", o: mejorDe((o) => o.tipo === "caucion" && o.plazoDias !== null && o.plazoDias <= dias) },
      {
        titulo: "LECAP",
        o:
          candidatas
            .filter((o) => o.tipo === "lecap" && o.plazoDias !== null)
            .sort((a, b) => Math.abs((a.plazoDias ?? 0) - dias) - Math.abs((b.plazoDias ?? 0) - dias))[0] ?? null,
        nota: "la de vencimiento más parecido",
      },
    ];
    const mejores = grupos.filter((g): g is { titulo: string; o: OpcionPesos; nota?: string } => g.o !== null);
    // Las elegidas que no están ya como la mejor de su tipo, con su propia aclaración (plazo, vencimiento, condiciones).
    const extra = elegidas
      .map((id) => todas.find((o) => o.id === id))
      .filter((o): o is OpcionPesos => !!o && !mejores.some((m) => m.o.id === o.id))
      // Mismo título que la fila de la mejor de su tipo (una letra elegida dice LECAP o BONCAP, no "Letra del Tesoro").
      .map((o) => ({ titulo: o.tipo === "lecap" ? (o.nombre.startsWith("BONCAP") ? "BONCAP" : "LECAP") : TIPO_OPCION[o.tipo], o, nota: notaOpcion(o, dias) }));
    return [...mejores, ...extra]
      .map((g) => {
        const ganancia = gananciaConTope(monto, g.o.tea, dias, g.o.tope).toNumber();
        const final = monto + ganancia;
        const real = final / (1 + inflacionPeriodo) - monto;
        return { ...g, elegida: elegidas.includes(g.o.id), ganancia, real, rendimiento: ganancia / monto, rendimientoReal: (1 + ganancia / monto) / (1 + inflacionPeriodo) - 1 };
      })
      .sort((a, b) => b.ganancia - a.ganancia);
  }, [opciones, todas, monto, dias, inflacionPeriodo, elegidas]);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-16" data-testid="simulador">
      <div className="flex flex-col gap-6">
        <MoneyInput etiqueta="Ponés" valor={monto} onChange={setMonto} tamano="lg" />
        <Slider etiqueta="Durante" valor={dias} onChange={setDias} min={7} max={365} formato={(v) => `${v} días`} />
        <div className="flex flex-col gap-2">
          <span className="text-label">Inflación supuesta</span>
          <SegmentedControl
            etiqueta="Escenario de inflación"
            ancho="lleno"
            valor={escenario}
            onChange={setEscenario}
            opciones={[
              { valor: "baja", etiqueta: "Baja" },
              { valor: "rem", etiqueta: "REM" },
              { valor: "alta", etiqueta: "Alta" },
            ]}
          />
          <p className="text-chico text-text-2">
            {porcentaje(mensual, 1)} por mes · {porcentaje(inflacionPeriodo, 1)} en {dias} días.{" "}
            {escenario === "rem" ? "Es la mediana del Relevamiento de Expectativas del BCRA." : escenario === "baja" ? "Medio punto menos por mes que el REM." : "Un punto más por mes que el REM."}
          </p>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Calculá cualquier opción</span>
          {/* Siempre vuelve a "Elegí…": cada opción elegida se suma a la lista, y se puede elegir otra. */}
          <select
            value=""
            onChange={(e) => elegir(e.target.value)}
            data-testid="simulador-elegir"
            className="h-11 w-full appearance-none truncate rounded-(--radius-control) border border-border-strong bg-surface-2 bg-[length:16px] bg-[right_12px_center] bg-no-repeat px-3.5 pr-9 text-[16px] font-medium outline-none focus:border-accent"
            style={{ backgroundImage: FLECHA }}
          >
            <option value="">Elegí una billetera, banco, fondo o letra</option>
            {paraElegir.map((g) => (
              <optgroup key={g.etiqueta} label={g.etiqueta}>
                {g.opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.etiqueta}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <span className="text-chico text-text-2">Se suma a la lista con la misma cuenta, ordenada por lo que ganás. Podés sumar varias.</span>
        </label>
      </div>
      <div>
        <div className="hidden grid-cols-[minmax(0,1fr)_120px_120px_100px] gap-4 border-b border-border pb-2 text-label md:grid">
          <span>Alternativa</span>
          <span className="text-right">Ganás</span>
          <span className="text-right">En pesos de hoy</span>
          <span className="text-right">Real</span>
        </div>
        <ul>
          {filas.map((f, i) => (
            <li
              key={f.o.id}
              id={`sim-${f.o.id}`}
              className={cn("grid scroll-mt-24 grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-border py-4 md:grid-cols-[minmax(0,1fr)_120px_120px_100px] md:items-center", i === 0 && "bg-accent-soft -mx-3 px-3")}
            >
              <div className="flex min-w-0 items-center gap-3">
                <ProviderMark proveedorId={f.o.proveedorId} />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-chico text-text-3">
                    {f.titulo}
                    {f.elegida && <span className="rounded-full border border-accent px-2 text-micro font-medium text-accent">Elegida</span>}
                  </p>
                  <p className="truncate text-[15px] font-medium">
                    {f.o.nombre}
                    {/* Una elegida puede ser un banco a otro plazo, otra clase de fondo o otra cuenta del mismo banco. Si el
                        detalle es la condición, va una sola vez: entera, en la aclaración de abajo. */}
                    {f.elegida && f.o.detalle && f.o.detalle !== f.o.condicion && f.o.tipo !== "lecap" && f.o.tipo !== "caucion" && <span className="font-normal text-text-2"> · {f.o.detalle}</span>}
                  </p>
                  <p className="text-micro text-pretty">
                    {porcentaje(f.o.tea, 1)} TEA{f.nota ? ` · ${f.nota}` : ""}
                    {f.o.tope && monto > f.o.tope ? ` · rinde hasta ${pesos(f.o.tope)}` : ""}
                    {f.elegida && (
                      <>
                        {" · "}
                        <button type="button" onClick={() => setElegidas((e) => e.filter((x) => x !== f.o.id))} className="underline underline-offset-2 hover:text-loss" aria-label={`Quitar ${f.o.nombre} de la lista`}>
                          Quitar
                        </button>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <p className="tabular text-right text-[17px] font-medium">+ {pesos(f.ganancia)}</p>
              <p className="tabular col-start-2 text-right text-chico text-text-2 md:col-start-auto md:text-[15px]">
                <span className="md:hidden">Real: </span>
                {f.real >= 0 ? "+ " : "− "}
                {pesos(Math.abs(f.real), 0)}
              </p>
              <p
                className={cn(
                  "tabular hidden text-right text-[15px] font-medium md:block",
                  Math.abs(f.rendimientoReal) < 0.0005 ? "text-text-2" : f.rendimientoReal > 0 ? "text-gain" : "text-loss",
                )}
              >
                {delta(f.rendimientoReal, 1)}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-micro">
          “En pesos de hoy” descuenta la inflación supuesta: si es negativo, la plata pierde poder de compra aunque crezca en pesos. Las tasas pueden cambiar durante el período (salvo en la LECAP y el plazo fijo). Es una
          comparación, no una recomendación.
        </p>
        <p className="mt-2 text-micro">{TIPO_OPCION.lecap} y caución requieren cuenta en un broker.</p>
      </div>
    </div>
  );
}
