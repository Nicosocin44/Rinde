"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { mesesCalendario, sumarMeses, type AporteMeta, type ContextoMeta, type EstadoMeta, type InstrumentoMeta, type Meta } from "@/lib/calculos";
import { dinero, mesAnio, mesLargo, simboloMoneda } from "@/lib/format";
import { paraGuardar } from "@/lib/metas/contada";
import { aInstrumento, evaluarConLugar, lugarCorto, paraElPlan, ultimoLugar, type LugarConTasa } from "@/lib/metas/donde";
import { recordarLugar, useLugarRecordado } from "@/lib/metas/lugar-guardado";
import { claseCampo, ElegirLugar, quietaDe } from "./elegir-lugar";

const nuevoId = () => crypto.randomUUID();

/** Hasta 10 años: más lejos, la cuenta con las tasas de hoy no dice nada. */
const MESES_TOPE = 120;
/** Los meses que marca la barra para una fecha ya elegida. */
const mesesDeBarra = (hoy: string, fecha: string) => Math.min(MESES_TOPE, Math.max(1, Math.round(mesesCalendario(hoy, fecha))));
const enMeses = (hoy: string) => (v: number) => `${v} ${v === 1 ? "mes" : "meses"} · ${mesAnio(sumarMeses(hoy, v))}`;

/** Lo que el selector muestra elegido al abrir: donde puso plata la última vez, el lugar del plan o, si no hay, la plata quieta. */
function lugarInicial(meta: Meta, lugares: LugarConTasa[]): InstrumentoMeta {
  const l = ultimoLugar(meta) ?? meta.lugar;
  if (!l) return quietaDe(meta.moneda);
  // Si es uno de los de hoy, va con la tasa de hoy.
  return aInstrumento(lugares.find((x) => x.id === l.id) ?? l);
}

export function FormMovimiento({ meta, hoy, lugares, onGuardar }: { meta: Meta; hoy: string; lugares: LugarConTasa[]; onGuardar: (a: AporteMeta) => void }) {
  const idFecha = useId();
  // Un id por cada vez que se abre: dos clics seguidos en Guardar son el mismo movimiento.
  const idMovimiento = useRef<string>(null);
  const [sentido, setSentido] = useState<"pongo" | "saco">("pongo");
  const [monto, setMonto] = useState(meta.aporteMensual);
  const [fecha, setFecha] = useState(hoy);
  const usados = useMemo(() => {
    const vistos = new Map<string, InstrumentoMeta>();
    for (const a of [...meta.aportes].sort((x, y) => y.fecha.localeCompare(x.fecha))) if (!vistos.has(a.instrumento.id)) vistos.set(a.instrumento.id, a.instrumento);
    return [...vistos.values()];
  }, [meta.aportes]);
  const [instrumento, setInstrumento] = useState<InstrumentoMeta | null>(() => lugarInicial(meta, lugares));
  const valido = monto > 0 && instrumento !== null && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= hoy;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (valido) onGuardar({ id: (idMovimiento.current ??= nuevoId()), fecha, monto: sentido === "pongo" ? monto : -monto, instrumento: instrumento!, cargado: new Date().toISOString() });
      }}
    >
      {usados.length > 0 && (
        <SegmentedControl
          etiqueta="Qué hiciste"
          ancho="lleno"
          valor={sentido}
          onChange={(v) => {
            setSentido(v);
            setInstrumento(lugarInicial(meta, lugares));
          }}
          opciones={[
            { valor: "pongo", etiqueta: "Puse plata" },
            { valor: "saco", etiqueta: "Saqué plata" },
          ]}
        />
      )}
      <MoneyInput etiqueta={sentido === "pongo" ? "Cuánto pusiste" : "Cuánto sacaste"} moneda={simboloMoneda(meta.moneda)} valor={monto} onChange={setMonto} tamano="lg" />
      <ElegirLugar key={sentido} moneda={meta.moneda} lugares={lugares} usados={usados} soloUsados={sentido === "saco"} valor={instrumento} onChange={setInstrumento} />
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
function Resultado({ meta, lugares, contexto, hoy }: { meta: Meta; lugares: LugarConTasa[]; contexto: ContextoMeta; hoy: string }) {
  if (meta.objetivo <= 0) return <p className="min-h-12 text-bajada-chica">Decime cuánto cuesta y te digo cuánto poner por mes.</p>;
  const { estado: e, lugar } = evaluarConLugar(meta, lugares, contexto, hoy);
  const $ = (x: number) => dinero(x, meta.moneda, 0);
  let detalle = `Llegás en ${mesLargo(meta.fechaObjetivo)}.`;
  if (meta.aporteMensual > 0) {
    const con = `Con ${$(meta.aporteMensual)}`;
    detalle = e.llegaEnFecha ? `${con} llegás a tiempo.` : e.mesesConTuAporte === null ? `${con} todavía no alcanza.` : `${con} llegás en ${mesLargo(sumarMeses(hoy, e.mesesConTuAporte))}.`;
  }
  return (
    <div aria-live="polite" className="min-h-12">
      <p className="text-h3">{e.cumplida ? "Con lo que ya tenés, llegás." : <>Poné <span className="tabular">{$(e.aporteNecesario)}</span> por mes</>}</p>
      {!e.cumplida && (
        <p className="text-chico text-text-2">
          {lugarCorto(lugar)}. {detalle}
        </p>
      )}
    </div>
  );
}

const PREGUNTA: Record<Meta["moneda"], string> = { ARS: "Elegí tu billetera, broker o banco", USD: "Elegí dónde" };

/**
 * Armar una meta a mano: lo indispensable primero (qué, cuánto, cuándo) y lo demás, opcional. `inicial` es lo que ya se
 * sabe: el nombre de una sugerencia o la meta entera que entendió Rindecito, para cambiarle algo.
 */
export function HojaNuevaMeta({
  abierta,
  inicial,
  hoy,
  contexto,
  lugares,
  onCerrar,
  onGuardar,
}: {
  abierta: boolean;
  inicial: Partial<Meta>;
  hoy: string;
  contexto: ContextoMeta;
  lugares: LugarConTasa[];
  onCerrar: () => void;
  onGuardar: (m: Meta) => void;
}) {
  const idForm = useId();
  const idNombre = useId();
  // Un id por formulario: dos clics seguidos en Guardar son la misma meta.
  const idMeta = useRef<string>(null);
  const [nombre, setNombre] = useState(inicial.nombre ?? "");
  const [moneda, setMoneda] = useState<Meta["moneda"]>(inicial.moneda ?? "ARS");
  const [objetivo, setObjetivo] = useState(inicial.objetivo ?? 0);
  const [tenes, setTenes] = useState(inicial.aportes?.[0]?.monto ?? 0);
  const [meses, setMeses] = useState(inicial.fechaObjetivo ? mesesDeBarra(hoy, inicial.fechaObjetivo) : 12);
  // Sin mover la barra, queda la fecha exacta que ya tenía.
  const [fechaDicha, setFechaDicha] = useState(inicial.fechaObjetivo ?? null);
  const fechaObjetivo = fechaDicha ?? sumarMeses(hoy, meses);
  const [aporte, setAporte] = useState(0);
  // undefined = todavía no se sabe nada: va el lugar que dijo la última vez (en pesos), si dijo alguno.
  const recordado = useLugarRecordado(lugares);
  const [elegido, setElegido] = useState<InstrumentoMeta | null | undefined>(inicial.lugar);
  const lugar = elegido === undefined ? (moneda === "ARS" ? recordado : null) : elegido;
  // Lo que ya tiene está, salvo que diga otra cosa, en el mismo lugar.
  const [dondeEsta, setDondeEsta] = useState<InstrumentoMeta | null | undefined>(undefined);
  const donde = dondeEsta === undefined ? (lugar ?? quietaDe(moneda)) : dondeEsta;

  const borrador: Meta = useMemo(
    () => ({
      id: "borrador",
      nombre: nombre.trim(),
      moneda,
      objetivo,
      fechaObjetivo,
      aporteMensual: aporte,
      teaManual: null,
      lugar,
      creada: hoy,
      aportes: tenes > 0 && donde ? [{ id: "inicial", fecha: hoy, monto: tenes, instrumento: donde }] : [],
      ajustes: [],
    }),
    [nombre, moneda, objetivo, hoy, fechaObjetivo, aporte, lugar, tenes, donde],
  );
  const valida = borrador.nombre.length > 0 && objetivo > 0 && (tenes === 0 || donde !== null);
  const signo = simboloMoneda(moneda);
  const sinLetras = useMemo(() => paraElPlan(lugares), [lugares]);

  return (
    <Sheet
      abierto={abierta}
      onCambio={(a) => !a && onCerrar()}
      titulo="Nueva meta"
      descripcion="Qué querés, cuánto cuesta y para cuándo."
      pie={
        <div className="flex flex-col gap-3">
          <Resultado meta={borrador} lugares={lugares} contexto={contexto} hoy={hoy} />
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
          if (!valida) return;
          if (moneda === "ARS" && lugar) recordarLugar(lugar);
          onGuardar({ ...paraGuardar(borrador), id: (idMeta.current ??= nuevoId()) });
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
              setElegido(undefined);
              setDondeEsta(undefined);
            }}
            opciones={[
              { valor: "ARS", etiqueta: "En pesos" },
              { valor: "USD", etiqueta: "En dólares" },
            ]}
          />
        </div>
        <Slider
          etiqueta="Para cuándo"
          valor={meses}
          onChange={(v) => {
            setMeses(v);
            setFechaDicha(null);
          }}
          min={1}
          max={MESES_TOPE}
          formato={enMeses(hoy)}
        />
        <ElegirLugar key={`plan-${moneda}-${recordado?.id}`} etiqueta="Dónde ponés la plata" moneda={moneda} lugares={sinLetras} pregunta={PREGUNTA[moneda]} valor={lugar} onChange={setElegido} />

        <div role="group" aria-labelledby={`${idForm}-opcional`} className="flex flex-col gap-6 border-t border-border pt-5">
          <p id={`${idForm}-opcional`} className="text-bajada-chica">
            Si querés, sumá esto
          </p>
          <MoneyInput etiqueta="Lo que ya tenés juntado" moneda={signo} valor={tenes} onChange={setTenes} />
          {tenes > 0 && <ElegirLugar key={`tenes-${moneda}`} etiqueta="Dónde está" moneda={moneda} lugares={lugares} valor={donde} onChange={setDondeEsta} />}
          <MoneyInput etiqueta="Lo que podés poner por mes" moneda={signo} valor={aporte} onChange={setAporte} />
        </div>
      </form>
    </Sheet>
  );
}

/**
 * Ajustar el plan: mover la fecha, cambiar cuánto podés poner por mes o dónde lo ponés, sin borrar la meta y empezar de
 * nuevo. Guarda solo esos datos; la plata cargada no se toca.
 */
export function HojaPlan({
  abierta,
  meta,
  hoy,
  contexto,
  lugares,
  onCerrar,
  onGuardar,
}: {
  abierta: boolean;
  meta: Meta;
  hoy: string;
  contexto: ContextoMeta;
  lugares: LugarConTasa[];
  onCerrar: () => void;
  onGuardar: (m: Meta) => void;
}) {
  const idForm = useId();
  const pasada = meta.fechaObjetivo < hoy;
  const [meses, setMeses] = useState(pasada ? 6 : mesesDeBarra(hoy, meta.fechaObjetivo));
  // Sin mover el control, la fecha queda con el día exacto que ya tenía.
  const [movio, setMovio] = useState(pasada);
  const [aporte, setAporte] = useState(meta.aporteMensual);
  const recordado = useLugarRecordado(lugares);
  const [lugar, setLugar] = useState<InstrumentoMeta | null>(() => {
    if (meta.lugar) return meta.lugar;
    // Las metas viejas podían guardar solo una tasa escrita a mano: sigue valiendo, con nombre.
    if (meta.teaManual !== null) return { id: "otro-mi tasa", nombre: "Mi tasa", tipo: "otro", tea: meta.teaManual };
    return ultimoLugar(meta) ?? (meta.moneda === "ARS" ? recordado : null);
  });
  const sinLetras = useMemo(() => paraElPlan(lugares), [lugares]);
  const nueva: Meta = { ...meta, fechaObjetivo: movio ? sumarMeses(hoy, meses) : meta.fechaObjetivo, aporteMensual: aporte, lugar, teaManual: null };
  return (
    <Sheet
      abierto={abierta}
      onCambio={(a) => !a && onCerrar()}
      titulo="Ajustar el plan"
      descripcion="La plata que ya cargaste queda igual."
      pie={
        <div className="flex flex-col gap-3">
          <Resultado meta={nueva} lugares={lugares} contexto={contexto} hoy={hoy} />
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
          if (meta.moneda === "ARS" && lugar) recordarLugar(lugar);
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
        <ElegirLugar etiqueta="Dónde ponés la plata" moneda={meta.moneda} lugares={sinLetras} pregunta={PREGUNTA[meta.moneda]} valor={lugar} onChange={setLugar} />
        <MoneyInput etiqueta="Lo que podés poner por mes" moneda={simboloMoneda(meta.moneda)} valor={aporte} onChange={setAporte} tamano="lg" />
      </form>
    </Sheet>
  );
}
