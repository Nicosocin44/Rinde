"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { MoneyInput, NumberField } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { evaluarMeta, mesesCalendario, sumarMeses, type AporteMeta, type ContextoMeta, type EstadoMeta, type InstrumentoMeta, type Meta } from "@/lib/calculos";
import { dinero, mesAnio, mesLargo, porcentaje, simboloMoneda } from "@/lib/format";
import { aInstrumento, DOLARES_GUARDADOS, SIN_INVERTIR, TIPOS_INSTRUMENTO, type OpcionInstrumento } from "@/lib/metas/instrumentos";
import type { ReferenciaMeta } from "@/lib/metas/supuestos";

const nuevoId = () => crypto.randomUUID();

const claseCampo =
  "h-11 w-full min-w-0 rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] text-text outline-none transition-colors placeholder:text-text-3 focus:border-accent focus:bg-surface";

/** Hasta 10 años: más lejos, la cuenta con las tasas de hoy no dice nada. */
const MESES_TOPE = 120;
const enMeses = (hoy: string) => (v: number) => `${v} ${v === 1 ? "mes" : "meses"} · ${mesAnio(sumarMeses(hoy, v))}`;

/** Lo que el selector muestra elegido al abrir: el último instrumento usado, o "sin invertir" / "dólares guardados". */
function instrumentoInicial(moneda: Meta["moneda"], usados: InstrumentoMeta[], opciones: OpcionInstrumento[]): InstrumentoMeta {
  const u = usados[0];
  if (!u) return moneda === "ARS" ? SIN_INVERTIR : DOLARES_GUARDADOS;
  // Si es una opción del comparador, la TEA se actualiza a la de hoy.
  const deHoy = opciones.find((o) => o.id === u.id);
  return deHoy ? aInstrumento(deHoy) : u;
}

/**
 * Selector de instrumento: primero los que ya usa la meta, después las opciones reales de hoy agrupadas por tipo,
 * y al final "sin invertir" y "otro" (nombre y TEA a mano). En dólares: dólares guardados u otro.
 */
function ElegirInstrumento({
  moneda,
  opciones,
  usados,
  soloUsados = false,
  onChange,
}: {
  moneda: Meta["moneda"];
  opciones: OpcionInstrumento[];
  usados: InstrumentoMeta[];
  soloUsados?: boolean;
  onChange: (i: InstrumentoMeta | null) => void;
}) {
  const id = useId();
  const base = moneda === "ARS" ? SIN_INVERTIR : DOLARES_GUARDADOS;
  const inicial = usados[0]?.id ?? base.id;
  const [valor, setValor] = useState(inicial);
  const [nombreOtro, setNombreOtro] = useState("");
  const [teaOtro, setTeaOtro] = useState(0);

  const grupos = useMemo(() => {
    const porTipo = new Map<string, OpcionInstrumento[]>();
    if (moneda === "ARS") for (const o of opciones) porTipo.set(o.tipo, [...(porTipo.get(o.tipo) ?? []), o]);
    return [...porTipo.entries()];
  }, [moneda, opciones]);

  const resolver = (v: string, nombre = nombreOtro, tea = teaOtro): InstrumentoMeta | null => {
    if (v === "otro") return nombre.trim() ? { id: `otro-${nombre.trim().toLowerCase()}`, nombre: nombre.trim(), tipo: "otro", tea: tea / 100 } : null;
    const usado = usados.find((u) => u.id === v);
    if (usado) {
      // Si es una opción del comparador, la TEA se actualiza a la de hoy.
      const deHoy = opciones.find((o) => o.id === v);
      return deHoy ? aInstrumento(deHoy) : usado;
    }
    if (v === base.id) return base;
    const o = opciones.find((x) => x.id === v);
    return o ? aInstrumento(o) : null;
  };

  const cambiar = (v: string, nombre?: string, tea?: number) => {
    setValor(v);
    if (nombre !== undefined) setNombreOtro(nombre);
    if (tea !== undefined) setTeaOtro(tea);
    onChange(resolver(v, nombre ?? nombreOtro, tea ?? teaOtro));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-label">
          Dónde
        </label>
        <select
          id={id}
          value={valor}
          onChange={(ev) => cambiar(ev.target.value)}
          className={claseCampo}
        >
          {usados.length > 0 && (
            <optgroup label="Lo que ya usás en esta meta">
              {usados.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </optgroup>
          )}
          {!soloUsados && (
            <>
              {!usados.some((u) => u.id === base.id) && <option value={base.id}>{base.nombre}</option>}
              {grupos.map(([tipo, lista]) => (
                <optgroup key={tipo} label={`${TIPOS_INSTRUMENTO[tipo] ?? tipo} · rinden hoy`}>
                  {lista
                    .filter((o) => !usados.some((u) => u.id === o.id))
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {aInstrumento(o).nombre} · {porcentaje(o.tea, 1)}
                      </option>
                    ))}
                </optgroup>
              ))}
              <option value="otro">Otro…</option>
            </>
          )}
        </select>
      </div>
      {valor === "otro" && (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-otro`} className="text-label">
              Nombre
            </label>
            <input
              id={`${id}-otro`}
              value={nombreOtro}
              maxLength={50}
              onChange={(ev) => cambiar("otro", ev.target.value)}
              placeholder={moneda === "ARS" ? "Ej.: CEDEARs en mi broker" : "Ej.: cuenta en dólares"}
              className={claseCampo}
            />
          </div>
          <NumberField etiqueta="Rinde por año" valor={teaOtro} onChange={(v) => cambiar("otro", undefined, v)} sufijo="% TEA" min={0} max={300} paso={1} decimales={1} />
        </div>
      )}
    </div>
  );
}

export function FormMovimiento({ meta, hoy, opciones, onGuardar }: { meta: Meta; hoy: string; opciones: OpcionInstrumento[]; onGuardar: (a: AporteMeta) => void }) {
  const idFecha = useId();
  const [sentido, setSentido] = useState<"pongo" | "saco">("pongo");
  const [monto, setMonto] = useState(meta.aporteMensual);
  const [fecha, setFecha] = useState(hoy);
  const usados = useMemo(() => {
    const vistos = new Map<string, InstrumentoMeta>();
    for (const a of [...meta.aportes].sort((x, y) => y.fecha.localeCompare(x.fecha))) if (!vistos.has(a.instrumento.id)) vistos.set(a.instrumento.id, a.instrumento);
    return [...vistos.values()];
  }, [meta.aportes]);
  const [instrumento, setInstrumento] = useState<InstrumentoMeta | null>(() => instrumentoInicial(meta.moneda, usados, opciones));
  const valido = monto > 0 && instrumento !== null && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= hoy;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (valido) onGuardar({ id: nuevoId(), fecha, monto: sentido === "pongo" ? monto : -monto, instrumento: instrumento!, cargado: new Date().toISOString() });
      }}
    >
      {usados.length > 0 && (
        <SegmentedControl
          etiqueta="Qué hiciste"
          ancho="lleno"
          valor={sentido}
          onChange={(v) => {
            setSentido(v);
            setInstrumento(instrumentoInicial(meta.moneda, usados, opciones));
          }}
          opciones={[
            { valor: "pongo", etiqueta: "Puse plata" },
            { valor: "saco", etiqueta: "Saqué plata" },
          ]}
        />
      )}
      <MoneyInput etiqueta={sentido === "pongo" ? "Cuánto pusiste" : "Cuánto sacaste"} moneda={simboloMoneda(meta.moneda)} valor={monto} onChange={setMonto} tamano="lg" />
      <ElegirInstrumento key={sentido} moneda={meta.moneda} opciones={opciones} usados={usados} soloUsados={sentido === "saco"} onChange={setInstrumento} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={idFecha} className="text-label">
          Cuándo
        </label>
        <input id={idFecha} type="date" value={fecha} max={hoy} onChange={(ev) => setFecha(ev.target.value)} className={claseCampo} />
      </div>
      <Button type="submit" variante="primario" tamano="lg" disabled={!valido}>
        Guardar
      </Button>
    </form>
  );
}

export function FormValores({ meta, estado, hoy, onGuardar }: { meta: Meta; estado: EstadoMeta; hoy: string; onGuardar: (m: Meta) => void }) {
  const editables = estado.tenencias.filter((t) => t.instrumento.tea > 0);
  const [valores, setValores] = useState<Record<string, number>>(() => Object.fromEntries(editables.map((t) => [t.instrumento.id, Math.round(t.valor)])));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        ev.preventDefault();
        const nuevos = editables
          .filter((t) => Math.abs((valores[t.instrumento.id] ?? 0) - Math.round(t.valor)) >= 1)
          .map((t) => ({ id: nuevoId(), fecha: hoy, instrumentoId: t.instrumento.id, valor: valores[t.instrumento.id] ?? 0, cargado: new Date().toISOString() }));
        // Un ajuste por instrumento y por día: el nuevo reemplaza al de hoy.
        const ajustes = [...meta.ajustes.filter((j) => !(j.fecha === hoy && nuevos.some((x) => x.instrumentoId === j.instrumentoId))), ...nuevos];
        onGuardar({ ...meta, ajustes });
      }}
    >
      {editables.map((t) => (
        <div key={t.instrumento.id} className="flex flex-col gap-1">
          <MoneyInput etiqueta={t.instrumento.nombre} moneda={simboloMoneda(meta.moneda)} valor={valores[t.instrumento.id] ?? 0} onChange={(v) => setValores((x) => ({ ...x, [t.instrumento.id]: v }))} />
          <p className="text-chico text-text-2">Estimado hoy: {dinero(t.valor, meta.moneda, 0)}</p>
        </div>
      ))}
      <Button type="submit" variante="primario" tamano="lg">
        Guardar
      </Button>
    </form>
  );
}

/** El resultado en vivo, fijo abajo de la hoja: siempre a la vista, no importa por qué campo vayas. */
function Resultado({ meta, contexto, hoy }: { meta: Meta; contexto: ContextoMeta; hoy: string }) {
  if (meta.objetivo <= 0) return <p className="min-h-12 text-bajada-chica">Decime cuánto cuesta y te digo cuánto poner por mes.</p>;
  const e = evaluarMeta(meta, contexto, hoy);
  const $ = (x: number) => dinero(x, meta.moneda, 0);
  let detalle: ReactNode = `y llegás en ${mesLargo(meta.fechaObjetivo)}.`;
  if (meta.aporteMensual > 0) {
    const con = `Con ${$(meta.aporteMensual)}`;
    detalle = e.llegaEnFecha ? `${con} llegás a tiempo.` : e.mesesConTuAporte === null ? `${con} todavía no alcanza.` : `${con} llegás en ${mesLargo(sumarMeses(hoy, e.mesesConTuAporte))}.`;
  }
  return (
    <div aria-live="polite" className="min-h-12">
      <p className="text-h3">{e.cumplida ? "Con lo que ya tenés, llegás." : <>Poné <span className="tabular">{$(e.aporteNecesario)}</span> por mes</>}</p>
      {!e.cumplida && <p className="text-chico text-text-2">{detalle}</p>}
    </div>
  );
}

/** Armar una meta a mano: lo indispensable primero (qué, cuánto, cuándo) y lo demás, opcional. */
export function HojaNuevaMeta({
  abierta,
  nombreInicial,
  hoy,
  contexto,
  referencia,
  opciones,
  onCerrar,
  onGuardar,
}: {
  abierta: boolean;
  nombreInicial: string;
  hoy: string;
  contexto: ContextoMeta;
  referencia: ReferenciaMeta;
  opciones: OpcionInstrumento[];
  onCerrar: () => void;
  onGuardar: (m: Meta) => void;
}) {
  const idForm = useId();
  const idNombre = useId();
  const [nombre, setNombre] = useState(nombreInicial);
  const [moneda, setMoneda] = useState<Meta["moneda"]>("ARS");
  const [objetivo, setObjetivo] = useState(0);
  const [tenes, setTenes] = useState(0);
  const [donde, setDonde] = useState<InstrumentoMeta | null>(SIN_INVERTIR);
  const [meses, setMeses] = useState(12);
  const [aporte, setAporte] = useState(0);
  const [rinde, setRinde] = useState<"hoy" | "propio">("hoy");
  const [teaPropia, setTeaPropia] = useState(0);

  const borrador: Meta = useMemo(
    () => ({
      id: "borrador",
      nombre: nombre.trim(),
      moneda,
      objetivo,
      fechaObjetivo: sumarMeses(hoy, meses),
      aporteMensual: aporte,
      // Dólares sin rendimiento elegido = "dólares guardados" (null); en pesos, null = la mejor opción de hoy.
      teaManual: moneda === "USD" ? (teaPropia > 0 ? teaPropia / 100 : null) : rinde === "propio" ? teaPropia / 100 : null,
      creada: hoy,
      aportes: tenes > 0 && donde ? [{ id: "inicial", fecha: hoy, monto: tenes, instrumento: donde }] : [],
      ajustes: [],
    }),
    [nombre, moneda, objetivo, hoy, meses, aporte, rinde, teaPropia, tenes, donde],
  );
  const valida = borrador.nombre.length > 0 && objetivo > 0 && (tenes === 0 || donde !== null);
  const signo = simboloMoneda(moneda);

  return (
    <Sheet
      abierto={abierta}
      onCambio={(a) => !a && onCerrar()}
      titulo="Nueva meta"
      descripcion="Qué querés, cuánto cuesta y para cuándo."
      pie={
        <div className="flex flex-col gap-3">
          <Resultado meta={borrador} contexto={contexto} hoy={hoy} />
          <Button type="submit" form={idForm} variante="primario" tamano="lg" disabled={objetivo <= 0}>
            Guardar meta
          </Button>
        </div>
      }
    >
      <form
        id={idForm}
        className="flex flex-col gap-6"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (valida) onGuardar({ ...borrador, id: nuevoId(), aportes: borrador.aportes.map((a) => ({ ...a, id: nuevoId(), cargado: new Date().toISOString() })) });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idNombre} className="text-label">
            Qué querés lograr
          </label>
          <input id={idNombre} value={nombre} required maxLength={60} autoComplete="off" onChange={(ev) => setNombre(ev.target.value)} placeholder="Ej.: viaje a Brasil" className={claseCampo} />
        </div>
        <div className="flex flex-col gap-3">
          <MoneyInput etiqueta={moneda === "ARS" ? "Cuánto cuesta hoy" : "Cuánto cuesta"} moneda={signo} valor={objetivo} onChange={setObjetivo} tamano="lg" />
          <SegmentedControl
            etiqueta="Moneda"
            ancho="lleno"
            valor={moneda}
            onChange={(v) => {
              setMoneda(v);
              setDonde(v === "ARS" ? SIN_INVERTIR : DOLARES_GUARDADOS);
            }}
            opciones={[
              { valor: "ARS", etiqueta: "En pesos" },
              { valor: "USD", etiqueta: "En dólares" },
            ]}
          />
        </div>
        <Slider etiqueta="Para cuándo" valor={meses} onChange={setMeses} min={1} max={MESES_TOPE} formato={enMeses(hoy)} />

        <div role="group" aria-labelledby={`${idForm}-opcional`} className="flex flex-col gap-6 border-t border-border pt-5">
          <p id={`${idForm}-opcional`} className="text-bajada-chica">
            Si querés, sumá esto
          </p>
          <MoneyInput etiqueta="Lo que ya tenés juntado" moneda={signo} valor={tenes} onChange={setTenes} />
          {tenes > 0 && <ElegirInstrumento key={moneda} moneda={moneda} opciones={opciones} usados={[]} onChange={setDonde} />}
          <MoneyInput etiqueta="Lo que podés poner por mes" moneda={signo} valor={aporte} onChange={setAporte} />
          {moneda === "ARS" ? (
            <div className="flex flex-col gap-3">
              <p className="text-label">Cuánto rinde lo que pongas cada mes</p>
              <SegmentedControl
                etiqueta="Cuánto rinde lo que pongas cada mes"
                ancho="lleno"
                valor={rinde}
                onChange={setRinde}
                opciones={[
                  { valor: "hoy", etiqueta: referencia ? `Lo mejor de hoy · ${porcentaje(referencia.tea, 1)}` : "Lo mejor de hoy" },
                  { valor: "propio", etiqueta: "Elijo yo" },
                ]}
              />
              {rinde === "propio" && <NumberField etiqueta="Rendimiento anual (TEA)" valor={teaPropia} onChange={setTeaPropia} sufijo="%" min={0} max={200} paso={1} decimales={1} />}
            </div>
          ) : (
            <NumberField etiqueta="Rendimiento anual en dólares" valor={teaPropia} onChange={setTeaPropia} sufijo="%" min={0} max={20} paso={0.5} decimales={1} />
          )}
        </div>
      </form>
    </Sheet>
  );
}

/**
 * Ajustar el plan: mover la fecha o cambiar cuánto podés poner por mes, sin borrar la meta y empezar de nuevo. Guarda solo
 * esos dos datos; la plata cargada no se toca.
 */
export function HojaPlan({ abierta, meta, hoy, contexto, onCerrar, onGuardar }: { abierta: boolean; meta: Meta; hoy: string; contexto: ContextoMeta; onCerrar: () => void; onGuardar: (m: Meta) => void }) {
  const idForm = useId();
  const pasada = meta.fechaObjetivo < hoy;
  const [meses, setMeses] = useState(pasada ? 6 : Math.min(MESES_TOPE, Math.max(1, Math.round(mesesCalendario(hoy, meta.fechaObjetivo)))));
  // Sin mover el control, la fecha queda con el día exacto que ya tenía.
  const [movio, setMovio] = useState(pasada);
  const [aporte, setAporte] = useState(meta.aporteMensual);
  const nueva: Meta = { ...meta, fechaObjetivo: movio ? sumarMeses(hoy, meses) : meta.fechaObjetivo, aporteMensual: aporte };
  return (
    <Sheet
      abierto={abierta}
      onCambio={(a) => !a && onCerrar()}
      titulo="Ajustar el plan"
      descripcion="La plata que ya cargaste queda igual."
      pie={
        <div className="flex flex-col gap-3">
          <Resultado meta={nueva} contexto={contexto} hoy={hoy} />
          <Button type="submit" form={idForm} variante="primario" tamano="lg">
            Guardar
          </Button>
        </div>
      }
    >
      <form
        id={idForm}
        className="flex flex-col gap-6"
        onSubmit={(ev) => {
          ev.preventDefault();
          onGuardar(nueva);
        }}
      >
        <Slider
          etiqueta="Para cuándo"
          valor={meses}
          onChange={(v) => {
            setMeses(v);
            setMovio(true);
          }}
          min={1}
          max={MESES_TOPE}
          formato={enMeses(hoy)}
        />
        <MoneyInput etiqueta="Lo que podés poner por mes" moneda={simboloMoneda(meta.moneda)} valor={aporte} onChange={setAporte} tamano="lg" />
      </form>
    </Sheet>
  );
}
