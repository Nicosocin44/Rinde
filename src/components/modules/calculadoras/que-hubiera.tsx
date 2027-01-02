"use client";

import { useMemo, useRef, useState } from "react";
import { CompartirResultado } from "@/components/ui/compartir";
import { Delta } from "@/components/ui/delta";
import { activosDisponibles, cuentaQueHubiera, enFrase, motivoSinActivo, PERIODOS_QH, QUE_HUBIERA, type ActivoQH, type PeriodoQH } from "@/lib/calculadoras/cuentas";
import type { HistoriaQH } from "@/lib/data/servicios/activos-qh";
import type { DatosQH, SerieQH } from "@/lib/data/servicios/que-hubiera";
import { fechaCorta, pesos, pesosCompacto, porcentaje } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Frase, HuecoLista, HuecoMonto } from "./frase";
import { HuecoActivo } from "./hueco-activo";
import { MarcoCalculadora, Respuesta } from "./marco";
import { TituloCalculadora } from "./titulo";

/**
 * "¿Qué hubiera pasado si…?": ponés un monto y una fecha del pasado y ves cuánto tendrías hoy en cada alternativa
 * (quieto, dólar MEP y blue, plazo fijo renovado, el activo que elijas, bitcoin), en pesos y contra la inflación.
 * `hoy`: el día en que se armó la página, el mismo de los datos.
 * `activos`: los que vienen con la página. El resto se busca, y su historia se pide al elegirlo.
 */
export function QueHubiera({ datos: inicial, activos, hoy }: { datos: DatosQH; activos: ActivoQH[]; hoy: string }) {
  const [monto, setMonto] = useState(QUE_HUBIERA.monto);
  const [periodo, setPeriodo] = useState<PeriodoQH>(QUE_HUBIERA.periodo);
  const disponibles = useMemo(() => activosDisponibles(inicial, activos), [inicial, activos]);
  const [pedidas, setPedidas] = useState<Record<string, SerieQH>>({});
  const datos = useMemo(() => ({ ...inicial, activos: { ...inicial.activos, ...pedidas } }), [inicial, pedidas]);
  const [activo, setActivo] = useState<ActivoQH | null>(disponibles[0] ?? null);
  const [trayendo, setTrayendo] = useState<ActivoQH | null>(null);
  const [falla, setFalla] = useState<string | null>(null);
  const ultimo = useRef("");

  // Mientras llega la historia queda a la vista la cuenta anterior. Si eligen otro en el medio, vale el último.
  const elegir = async (a: ActivoQH) => {
    ultimo.current = a.ticker;
    setFalla(null);
    if ((datos.activos[a.ticker]?.length ?? 0) > 1) {
      setTrayendo(null);
      setActivo(a);
      return;
    }
    setTrayendo(a);
    try {
      const r = await fetch(`/api/que-hubiera/historia?ticker=${encodeURIComponent(a.ticker)}`, { signal: AbortSignal.timeout(20_000) });
      if (ultimo.current !== a.ticker) return;
      if (r.status === 404) setFalla(`Nadie publica la historia de precios de ${a.nombre}. Probá con otro.`);
      else if (!r.ok) throw new Error(`La historia respondió ${r.status}`);
      else {
        const h = (await r.json()) as HistoriaQH;
        if (ultimo.current !== a.ticker) return;
        setPedidas((x) => ({ ...x, [a.ticker]: h.serie }));
        setActivo({ ...a, clase: h.clase, deEeuu: h.deEeuu });
      }
    } catch {
      if (ultimo.current === a.ticker) setFalla(`No pudimos traer los precios de ${a.nombre}. Probá de nuevo en un rato.`);
    }
    if (ultimo.current === a.ticker) setTrayendo(null);
  };
  const r = useMemo(() => cuentaQueHubiera(datos, monto, periodo, activo, hoy), [datos, monto, periodo, activo, hoy]);

  const mejor = r.escenarios[0];
  const quieto = r.escenarios.find((e) => e.id === "quieto");
  const maximo = Math.max(...r.escenarios.map((e) => e.valor), r.necesario ?? 0);
  const etiquetaPeriodo = PERIODOS_QH.find((p) => p.valor === periodo)!.etiqueta;
  const sinActivo = activo && motivoSinActivo(datos.activos[activo.ticker] ?? [], r.desde);
  const falta = (id: string) => !r.escenarios.some((e) => e.id === id);

  return (
    <MarcoCalculadora
      tema="sol"
      ancla="que-hubiera"
      titulo={<TituloCalculadora corto="¿Qué hubiera pasado?">Si hace un tiempo ponías tu plata en algo, ¿cuánto tendrías hoy?</TituloCalculadora>}
      frase={
        <>
        <Frase etiqueta="Tu plata de antes">
          Hace{" "}
          <HuecoLista etiqueta="Hace cuánto" valor={periodo} onChange={setPeriodo} opciones={PERIODOS_QH} /> tenía <HuecoMonto etiqueta="Monto" valor={monto} onChange={setMonto} cola="." /> ¿Y si los ponía en dólares, plazo fijo, bitcoin o{" "}
          <HuecoActivo etiqueta="Qué comprabas" elegido={trayendo ?? activo} cargando={trayendo !== null} sugeridos={disponibles} onElegir={elegir} cola="?" />
        </Frase>
        <p role="status" className="text-chico text-text-2 empty:hidden">
          {falla ?? (trayendo ? `Trayendo los precios de ${trayendo.nombre}…` : null)}
        </p>
        </>
      }
      respuesta={
        mejor && quieto ? (
          <Respuesta
            tema="sol"
            etiqueta={mejor.id === "quieto" ? "Nada le ganó a dejarla quieta: hoy tendrías" : `Con ${enFrase(mejor)}, que fue lo que más dejó, hoy tendrías`}
            cifra={mejor.valor}
            datos={[
              ...(mejor.id === "quieto" ? [] : [{ k: "Más que si la dejabas quieta", v: pesos(mejor.valor - monto, 0) }]),
              ...(r.necesario ? [{ k: "Para empatarle a la inflación", v: pesos(r.necesario, 0) }] : []),
            ]}
          >
            <CompartirResultado
              tamano="sm"
              texto="Compartir"
              color="sol"
              titulo={`Si hace ${etiquetaPeriodo} ponía ${pesosCompacto(monto)}`}
              cifra={pesos(mejor.valor, 0)}
              detalle={`Hoy tendría eso con ${enFrase(mejor)}${mejor.id !== "quieto" ? `; quieto en pesos, ${pesos(monto, 0)}` : ""}.`}
              nombreArchivo="que-hubiera-pasado"
            />
          </Respuesta>
        ) : (
          <section aria-label="Resultado" className="sobre-color flex flex-col justify-center rounded-(--radius-panel) bg-sol p-5 sm:p-7">
            <p className="text-h3">Poné un monto para ver la cuenta.</p>
          </section>
        )
      }
    >
      <h2 className="text-h3">Desde el {fechaCorta(r.desde, true)}, de mayor a menor</h2>
      <ol className="mt-3">
        {r.escenarios.map((e) => (
          <li key={e.id} className="border-t border-border py-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="min-w-0">
                <span className="block font-display text-[17px] font-semibold tracking-[-0.01em]">{e.nombre}</span>
                <span className="block text-chico text-text-3">{e.detalle}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="tabular block font-display text-[19px] font-bold tracking-[-0.02em]">{pesos(e.valor, 0)}</span>
                <Delta valor={e.ganancia} className="text-chico" />
              </span>
            </div>
            <div className="relative mt-2.5 h-3 rounded-full bg-surface-2" aria-hidden>
              <div className="h-full overflow-hidden rounded-full">
                <div className={cn("h-full origin-left rounded-full transition-transform duration-(--duration-long) ease-(--ease-standard)", e.id === mejor?.id ? "bg-(--tema)" : "bg-text-3/50")} style={{ transform: `scaleX(${e.valor / maximo})` }} />
              </div>
              {r.necesario && <span className="absolute -top-1 -bottom-1 w-0.5 bg-text" style={{ left: `calc(${(r.necesario / maximo) * 100}% - 1px)` }} />}
            </div>
            {e.real !== null && (
              <p className={cn("tabular mt-1.5 text-chico", e.real >= 0 ? "text-gain" : "text-loss")}>
                {e.real >= 0 ? "Le ganó" : "Perdió"} {porcentaje(Math.abs(e.real), 1)} {e.real >= 0 ? "a la" : "contra la"} inflación
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-4 max-w-3xl text-chico text-text-3">
        {r.necesario && "La rayita marca cuánto hacía falta para empatarle a la inflación (IPC del INDEC; el mes en curso, con la que espera el mercado). "}
        {activo && falta("activo") && `${activo.nombre} no aparece: ${sinActivo?.tipo === "arranca" ? `los precios que tenemos arrancan el ${fechaCorta(sinActivo.fecha, true)}` : "no tiene precios cerca de esas fechas"}. `}
        {falta("btc") && "Bitcoin no aparece: tenemos su precio en pesos desde febrero de 2023. "}
        Sin comisiones ni impuestos. Lo que pasó no dice qué va a pasar.
      </p>
    </MarcoCalculadora>
  );
}
