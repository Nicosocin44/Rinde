"use client";

import { Bell, Plus, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/estados";
import { MoneyInput, NumberField } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { alCambiarAlertas, borrarAlerta, guardarAlerta, limiteDeAlertas, listarAlertas, mensajeLimite } from "@/lib/alertas/almacen";
import { describir, evaluar, LIMITE_GRATIS, type Alerta, type FotoMercado } from "@/lib/alertas/evaluar";
import { PRO_ACTIVO } from "@/config/pro";
import { supabase } from "@/lib/cuenta/cliente";
import { useSesion, type Sesion } from "@/lib/cuenta/sesion";
import type { TipoDolar } from "@/lib/data/types";
import { abrirPro } from "@/lib/pro/cliente";
import { hace } from "@/lib/format";
import { cn } from "@/lib/cn";
import { fotoConActivos, tickersDeAlertas } from "@/lib/alertas/foto";
import { vencimientosLocales } from "./vigia";

/** Los tipos que se crean desde esta pantalla (la alerta de un activo se crea desde su ficha). */
type TipoAlerta = Exclude<Alerta["tipo"], "activo">;

/** Interruptor de encendido y apagado (las alertas y los mails). */
function Interruptor({ encendido, etiqueta, onClick, disabled, testid }: { encendido: boolean; etiqueta: string; onClick: () => void; disabled?: boolean; testid?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      aria-label={etiqueta}
      onClick={onClick}
      disabled={disabled}
      data-testid={testid}
      className={cn("relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors disabled:opacity-50", encendido ? "bg-accent" : "bg-surface-2 ring-1 ring-border-strong ring-inset")}
    >
      {/* `left-0`: dentro de un <button> el contenido va centrado, y sin él el círculo arrancaba del medio y se salía. */}
      <span className={cn("absolute top-[3px] left-0 size-5 rounded-full bg-white shadow-(--shadow-thumb) transition-transform duration-(--duration-short) ease-(--ease-standard)", encendido ? "translate-x-[21px]" : "translate-x-[3px]")} />
    </button>
  );
}

/** Una alerta con su estado actual. Se usa también en Inicio (sección de producto) con datos de ejemplo. */
export function FilaAlerta({ alerta, foto, onBorrar, onToggle }: { alerta: Alerta; foto: FotoMercado | null; onBorrar?: () => void; onToggle?: () => void }) {
  const r = foto ? evaluar(alerta, foto) : null;
  return (
    <li className="flex items-center gap-4 border-b border-border py-4 last:border-0">
      <Bell className={cn("size-[18px] shrink-0", r?.cumplida && alerta.activa ? "text-accent" : "text-text-3")} strokeWidth={1.5} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className={cn("text-[15px] font-medium", !alerta.activa && "text-text-3")}>{describir(alerta)}</p>
        <p className="truncate text-chico text-text-3">
          {r ? (
            <>
              {r.cumplida ? <span className="font-medium text-accent">Se cumple ahora</span> : "Todavía no"} · {r.actual}
            </>
          ) : (
            "Revisando…"
          )}
          {alerta.ultimaVez && <> · avisada {hace(alerta.ultimaVez)}</>}
        </p>
      </div>
      {onToggle && <Interruptor encendido={alerta.activa} etiqueta={alerta.activa ? "Pausar alerta" : "Activar alerta"} onClick={onToggle} />}
      {onBorrar && (
        <button type="button" onClick={onBorrar} aria-label="Borrar alerta" className="inline-flex size-10 items-center justify-center rounded-(--radius-control) text-text-3 hover:bg-surface-2 hover:text-loss">
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  );
}

/** Mientras se lee la dirección y lo guardado en el navegador: el mismo lugar que va a ocupar la pantalla. */
export function EsqueletoAlertas() {
  return (
    <div className="flex min-h-[70vh] flex-col gap-10" aria-busy="true" aria-label="Cargando tus alertas">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Skeleton className="h-19 w-32" />
        <Skeleton className="h-14 w-full rounded-full sm:w-48" />
      </div>
      <Skeleton className="h-46 w-full rounded-(--radius-card) sm:h-40" />
    </div>
  );
}

export function AlertasVista() {
  const params = useSearchParams();
  const toast = useToast();
  const sesion = useSesion();
  const [alertas, setAlertas] = useState<Alerta[] | null>(null);
  const [errorLista, setErrorLista] = useState(false);
  const [foto, setFoto] = useState<FotoMercado | null>(null);
  const [crear, setCrear] = useState(params.get("nueva") === "1");
  // El límite depende de Pro, que se guarda en el navegador: se lee después de montar (el servidor no lo sabe).
  const [plan, setPlan] = useState<{ limite: number; pro: boolean }>({ limite: LIMITE_GRATIS, pro: false });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Pro se guarda en el navegador: solo existe después de montar
    setPlan(limiteDeAlertas());
  }, [sesion]);

  // Con sesión, las alertas están en la cuenta: se vuelven a leer al entrar o salir.
  const quien = sesion.estado === "con" ? sesion.id : sesion.estado;
  useEffect(() => {
    if (quien === "cargando") return;
    let vivo = true;
    const leer = (fresca: boolean) =>
      listarAlertas({ fresca })
        .then((a) => {
          if (!vivo) return;
          setAlertas(a);
          setErrorLista(false);
        })
        .catch(() => vivo && setErrorLista(true));
    void leer(true);
    const desuscribir = alCambiarAlertas(() => void leer(false));
    return () => {
      vivo = false;
      desuscribir();
    };
  }, [quien]);
  // La foto se vuelve a pedir cuando cambia la lista: así una alerta nueva de un activo trae su precio.
  const tickersAlertas = tickersDeAlertas(alertas ?? []).sort().join(",");
  useEffect(() => {
    let vivo = true;
    vencimientosLocales()
      .then((v) => fotoConActivos(tickersAlertas ? tickersAlertas.split(",") : [], v))
      .then((f) => vivo && f && setFoto(f))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [tickersAlertas]);

  const activas = alertas?.filter((a) => a.activa).length ?? 0;
  const lleno = activas >= plan.limite;
  const guardar = async (a: Alerta, listo?: string) => {
    try {
      await guardarAlerta(a);
      if (listo) toast(listo);
      return true;
    } catch {
      toast("No pudimos guardar el cambio. Probá de nuevo en un rato.");
      return false;
    }
  };

  return (
    <div className="flex flex-col gap-10" data-testid="alertas">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-label">Alertas activas</p>
          <p className="tabular text-hero">
            {activas}
            <span className="text-[0.4em] font-medium text-text-3"> de {plan.limite}</span>
          </p>
        </div>
        <Button variante="primario" tamano="lg" onClick={() => (lleno ? toast(mensajeLimite(plan)) : setCrear(true))} disabled={errorLista} data-testid="nueva-alerta">
          <Plus />
          Nueva alerta
        </Button>
      </div>

      {errorLista ? (
        <ErrorState titulo="No pudimos traer tus alertas." detalle="Están guardadas en tu cuenta. Probá de nuevo en un rato: no hace falta crearlas otra vez." />
      ) : !alertas ? (
        <Skeleton className="h-46 w-full rounded-(--radius-card) sm:h-40" />
      ) : alertas.length === 0 ? (
        <EmptyState titulo="Todavía no tenés alertas." ayuda="Por ejemplo: avisame si el MEP pasa $ 1.650, si una billetera paga más de 25 % o si mi plazo fijo vence en 3 días." />
      ) : (
        <ul className="border-t border-border" data-testid="lista-alertas">
          {alertas.map((a) => (
            <FilaAlerta
              key={a.id}
              alerta={a}
              foto={foto}
              onBorrar={async () => {
                try {
                  await borrarAlerta(a.id);
                  toast("Alerta borrada");
                } catch {
                  toast("No pudimos borrar la alerta. Probá de nuevo en un rato.");
                }
              }}
              onToggle={async () => {
                if (!a.activa && lleno) return toast(mensajeLimite(plan));
                await guardar({ ...a, activa: !a.activa });
              }}
            />
          ))}
        </ul>
      )}

      <ComoAvisamos sesion={sesion} pro={plan.pro} />

      <Sheet abierto={crear} onCambio={setCrear} titulo="Nueva alerta">
        <FormAlerta
          onCrear={async (a) => {
            if (await guardar(a, "Alerta creada")) setCrear(false);
          }}
        />
      </Sheet>
    </div>
  );
}

/** Cómo llegan los avisos: en el sitio siempre; por mail, con Rinde Pro (con el interruptor para apagarlos). */
function ComoAvisamos({ sesion, pro }: { sesion: Sesion; pro: boolean }) {
  const conCuenta = sesion.estado === "con";
  return (
    <div className="max-w-2xl text-chico text-text-2" data-testid="como-avisamos">
      <p className="mb-1 font-medium text-text">¿Cómo te avisamos?</p>
      {conCuenta && pro ? (
        <>
          <p>
            Por mail a <span className="font-medium text-text">{sesion.email}</span>, cuando una alerta empieza a cumplirse. Las revisamos cada 10 minutos, aunque no tengas Rinde abierto, y te escribimos como mucho
            una vez cada 12 horas por alerta. Con una pestaña abierta, además, te avisamos acá.
          </p>
          <InterruptorMail
            usuario={sesion.id}
            que="alertas"
            etiqueta="Avisarme por mail"
            apagado="Listo: no te mandamos más mails de alertas. Te seguimos avisando acá."
          />
          <InterruptorMail
            usuario={sesion.id}
            que="cartera"
            etiqueta="Avisarme de mi cartera"
            detalle="Lo que vence, la plata que podría rendir más y los cobros sin reinvertir. Como mucho un mail por semana, más los vencimientos."
            apagado="Listo: no te mandamos más avisos de tu cartera. Los seguís viendo en Mi cartera."
          />
        </>
      ) : (
        <>
          <p>
            Mientras tengas una pestaña de Rinde abierta, revisamos tus alertas cada 3 minutos y te mostramos un aviso. {conCuenta ? "Tus alertas se guardan en tu cuenta." : "Tus alertas se guardan en este navegador."}
            {PRO_ACTIVO && " Con Rinde Pro también te llegan por mail, aunque no tengas Rinde abierto."}
          </p>
          {PRO_ACTIVO && (
            <Button variante="secundario" tamano="sm" className="mt-3" onClick={abrirPro}>
              Ver Rinde Pro
            </Button>
          )}
        </>
      )}
    </div>
  );
}

/** El interruptor de un tipo de mail (tabla `avisos_mail`, la misma del link "Dejar de recibir" de los mails). */
function InterruptorMail({ usuario, que, etiqueta, detalle, apagado }: { usuario: string; que: "alertas" | "cartera"; etiqueta: string; detalle?: string; apagado: string }) {
  const toast = useToast();
  const [encendido, setEncendido] = useState<boolean | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const sb = supabase();
      if (!sb) return;
      const { data, error } = await sb.from("avisos_mail").select(que).eq("user_id", usuario).maybeSingle<Record<string, boolean>>();
      // Si no se pudo leer, queda sin poder tocarse: no mostramos como encendido algo que no sabemos.
      if (vivo && !error) setEncendido(data ? Boolean(data[que]) : true);
    })();
    return () => {
      vivo = false;
    };
  }, [usuario, que]);

  async function cambiar() {
    const sb = supabase();
    if (!sb || encendido === null) return;
    const nuevo = !encendido;
    setGuardando(true);
    try {
      const { data, error } = await sb.from("avisos_mail").update({ [que]: nuevo }).eq("user_id", usuario).select(que);
      if (error) throw error;
      if (!data?.length) {
        const r = await sb.from("avisos_mail").insert({ user_id: usuario, [que]: nuevo });
        if (r.error) throw r.error;
      }
      setEncendido(nuevo);
      toast(nuevo ? "Listo: te avisamos por mail." : apagado);
    } catch {
      toast("No pudimos guardar el cambio. Probá de nuevo en un rato.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-4 flex items-start gap-3">
      <Interruptor encendido={encendido ?? true} etiqueta={etiqueta} onClick={cambiar} disabled={encendido === null || guardando} testid={`mail-${que}`} />
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] leading-[26px] text-text">{etiqueta}</span>
        {detalle && <span>{detalle}</span>}
      </span>
    </div>
  );
}

function FormAlerta({ onCrear }: { onCrear: (a: Alerta) => Promise<void> }) {
  const [tipo, setTipo] = useState<TipoAlerta>("precio");
  const [dolar, setDolar] = useState<TipoDolar>("mep");
  const [condicion, setCondicion] = useState<"mayor" | "menor">("mayor");
  const [valor, setValor] = useState(1650);
  const [tasa, setTasa] = useState(25);
  const [dias, setDias] = useState(3);
  const [activoSpread, setActivoSpread] = useState<"USD" | "USDT">("USD");

  const crear = () => {
    const base = { id: crypto.randomUUID(), creada: new Date().toISOString(), activa: true };
    const a: Alerta =
      tipo === "precio"
        ? { ...base, tipo, dolar, condicion, valor }
        : tipo === "tasa"
          ? { ...base, tipo, condicion: "mayor", valor: tasa / 100 }
          : tipo === "comparacion"
            ? { ...base, tipo }
            : tipo === "vencimiento"
              ? { ...base, tipo, dias }
              : { ...base, tipo, activo: activoSpread, condicion: "menor", valor };
    void onCrear(a);
  };

  const opcionesTipo: { valor: TipoAlerta; etiqueta: string; ayuda: string }[] = [
    { valor: "precio", etiqueta: "Precio del dólar", ayuda: "Avisame si el MEP pasa $ X" },
    { valor: "tasa", etiqueta: "Tasa", ayuda: "Si una billetera paga más de X %" },
    { valor: "comparacion", etiqueta: "Comparación", ayuda: "Si una LECAP rinde más que el plazo fijo" },
    { valor: "vencimiento", etiqueta: "Vencimiento", ayuda: "Si algo de mi cartera vence pronto" },
    { valor: "spread", etiqueta: "Dónde comprar", ayuda: "Si comprar dólares cuesta menos de $ X" },
  ];

  return (
    <div className="flex flex-col gap-5" data-testid="form-alerta">
      <fieldset>
        <legend className="mb-2 text-label">Avisame cuando…</legend>
        <ul className="flex flex-col gap-2">
          {opcionesTipo.map((o) => (
            <li key={o.valor}>
              <button
                type="button"
                aria-pressed={tipo === o.valor}
                onClick={() => {
                  setTipo(o.valor);
                  if (o.valor === "spread") setValor(1560);
                  if (o.valor === "precio") setValor(1650);
                }}
                className={cn("flex w-full flex-col rounded-(--radius-control) border px-4 py-2.5 text-left transition-colors", tipo === o.valor ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong")}
              >
                <span className="text-[15px] font-medium">{o.etiqueta}</span>
                <span className="text-chico text-text-3">{o.ayuda}</span>
              </button>
            </li>
          ))}
        </ul>
      </fieldset>

      {tipo === "precio" && (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="text-label">Dólar</span>
            <select value={dolar} onChange={(e) => setDolar(e.target.value as TipoDolar)} className="h-11 rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px]">
              {(["mep", "oficial", "blue", "ccl", "cripto", "tarjeta"] as TipoDolar[]).map((d) => (
                <option key={d} value={d}>
                  {d === "mep" ? "MEP" : d === "ccl" ? "CCL" : d.charAt(0).toUpperCase() + d.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <SegmentedControl
            etiqueta="Condición"
            ancho="lleno"
            valor={condicion}
            onChange={setCondicion}
            opciones={[
              { valor: "mayor", etiqueta: "Sube de" },
              { valor: "menor", etiqueta: "Baja de" },
            ]}
          />
          <MoneyInput etiqueta="Valor" valor={valor} onChange={setValor} />
        </>
      )}
      {tipo === "tasa" && <NumberField etiqueta="Más de" valor={tasa} onChange={setTasa} sufijo="% TNA" min={1} max={200} paso={0.5} decimales={1} />}
      {tipo === "vencimiento" && <NumberField etiqueta="Con anticipación de" valor={dias} onChange={(v) => setDias(Math.max(0, Math.round(v)))} sufijo="días" min={0} max={60} decimales={0} />}
      {tipo === "spread" && (
        <>
          <SegmentedControl
            etiqueta="Qué dólar"
            ancho="lleno"
            valor={activoSpread}
            onChange={setActivoSpread}
            opciones={[
              { valor: "USD", etiqueta: "Dólar" },
              { valor: "USDT", etiqueta: "USDT" },
            ]}
          />
          <MoneyInput etiqueta="Cuesta menos de" valor={valor} onChange={setValor} />
        </>
      )}
      <Button variante="primario" tamano="lg" onClick={crear} data-testid="crear-alerta">
        Crear alerta
      </Button>
    </div>
  );
}
