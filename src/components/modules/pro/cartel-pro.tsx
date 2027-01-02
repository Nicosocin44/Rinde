"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Ingreso } from "@/components/modules/cartera/cuenta";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { pro } from "@/config/pro";
import { supabase } from "@/lib/cuenta/cliente";
import { useSesion } from "@/lib/cuenta/sesion";
import { pesos } from "@/lib/format";
import { cambiarModo, usePreferencias } from "@/lib/preferencias";
import { confirmarConMercadoPago, llamarPro, suscripcionActual } from "@/lib/pro/api";
import { BENEFICIOS_PRO } from "@/lib/pro/beneficios";
import { guardarPro } from "@/lib/pro/cliente";
import { esPro, mensajeCanje, normalizarCodigo, type Suscripcion } from "@/lib/pro/estado";

const CAMPO = "h-12 w-full rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] outline-none focus:border-accent";

const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });

/** `16 de enero de 2027`. */
function dia(fecha: string | Date): string {
  return FECHA.format(typeof fecha === "string" ? new Date(fecha) : fecha);
}

type Cargado = { estado: "cargando" } | { estado: "listo"; suscripcion: Suscripcion | null } | { estado: "error" };

/**
 * El cartel de Rinde Pro: qué incluye, el pago con Mercado Pago (suscripción mensual) y el canje de un código
 * promocional. Pide entrar a la cuenta: Pro queda asociado a la cuenta, así sirve en el celular y en la compu.
 */
export function CartelPro({
  abierto,
  onCambio,
  quiereModo,
  volviendo,
  preapprovalId = null,
}: {
  abierto: boolean;
  /** Estable (useCallback): si cambia, el cartel vuelve a consultar la base. */
  onCambio: (abierto: boolean) => void;
  /** Tocó "Pro" para verlo: si ya lo tiene, no hace falta mostrarle el cartel. */
  quiereModo: boolean;
  volviendo: boolean;
  /** El número de suscripción que manda Mercado Pago al volver de pagar. */
  preapprovalId?: string | null;
}) {
  const sesion = useSesion();
  const toast = useToast();
  const [cargado, setCargado] = useState<Cargado>({ estado: "cargando" });
  // Lo que eligió antes de entrar a la cuenta: al entrar, sigue por ahí (el código ya abierto, por ejemplo).
  const [intencion, setIntencion] = useState<"pagar" | "codigo" | null>(null);

  const aplicar = useCallback((s: Suscripcion | null) => {
    guardarPro(s);
    setCargado({ estado: "listo", suscripcion: s });
  }, []);

  const activarModoPro = useCallback(() => {
    cambiarModo("pro");
    onCambio(false);
    toast("Listo: estás en modo Pro");
  }, [onCambio, toast]);

  const consultar = useCallback(
    async (conMercadoPago: boolean) => {
      setCargado({ estado: "cargando" });
      const s = conMercadoPago ? await confirmarConMercadoPago(preapprovalId) : await suscripcionActual();
      if (s === undefined) return setCargado({ estado: "error" });
      aplicar(s);
      if (!esPro(s)) return;
      if (conMercadoPago) cambiarModo("pro"); // Recién lo pagó.
      else if (quiereModo) activarModoPro();
    },
    [aplicar, activarModoPro, preapprovalId, quiereModo],
  );

  const idSesion = sesion.estado === "con" ? sesion.id : null;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- al abrir, consulta la base (sistema externo)
    if (abierto && idSesion) void consultar(volviendo);
  }, [abierto, idSesion, volviendo, consultar]);

  const suscripcion = cargado.estado === "listo" ? cargado.suscripcion : null;
  const tienePro = esPro(suscripcion);

  return (
    <Sheet abierto={abierto} onCambio={onCambio} titulo={tienePro ? "Tenés Rinde Pro" : "Rinde Pro"} descripcion={tienePro ? undefined : `${pesos(pro.precioMensual, 0)} por mes. Cancelás cuando quieras.`}>
      <div className="flex flex-col gap-6" data-testid="cartel-pro">
        {!tienePro && <Beneficios />}

        {sesion.estado === "no-disponible" && <p className="text-chico text-text-2">Pro no está disponible en este momento. Probá de nuevo más tarde.</p>}

        {sesion.estado === "sin" && !intencion && (
          <div className="flex flex-col gap-4 border-t border-border pt-5" data-testid="opciones-pro">
            <Button variante="primario" onClick={() => setIntencion("pagar")} data-testid="elegir-pagar">
              Pagar {pesos(pro.precioMensual, 0)} con Mercado Pago
            </Button>
            <Button variante="secundario" onClick={() => setIntencion("codigo")} data-testid="elegir-codigo">
              Tengo un código promocional
            </Button>
            <p className="text-micro">Cobro mensual automático, con tarjeta o dinero en cuenta. Cancelás cuando quieras y seguís con Pro hasta el final del mes que pagaste.</p>
          </div>
        )}

        {sesion.estado === "sin" && intencion && (
          <section className="flex flex-col gap-4 border-t border-border pt-5">
            <div className="flex flex-col gap-0.5">
              <p className="font-medium">{intencion === "pagar" ? "Antes de pagar, ingresá o creá tu cuenta" : "Para canjear el código, ingresá o creá tu cuenta"}</p>
              <p className="text-chico text-text-2">Pro queda en tu cuenta: lo tenés en el celular y en la compu. Es sin contraseña.</p>
            </div>
            <Ingreso origen="pro" alEntrar={() => toast("Ingresaste a tu cuenta")} nota="Usamos tu mail para tu cuenta y para avisarte de tu suscripción. No se lo vendemos a nadie." />
            <button type="button" className="self-start text-chico text-text-2 underline decoration-border-strong underline-offset-4 hover:text-text" onClick={() => setIntencion(null)}>
              Volver
            </button>
          </section>
        )}

        {sesion.estado === "con" && cargado.estado === "cargando" && (
          <div className="flex flex-col gap-3 border-t border-border pt-5" aria-busy="true">
            <p className="text-chico text-text-2">{volviendo ? "Confirmando tu pago con Mercado Pago…" : "Revisando tu cuenta…"}</p>
            <div className="h-12 animate-pulse rounded-(--radius-control) bg-surface-2" />
            <div className="h-12 animate-pulse rounded-full bg-surface-2" />
          </div>
        )}

        {sesion.estado === "con" && cargado.estado === "error" && (
          <div className="flex flex-col items-start gap-3 border-t border-border pt-5">
            <p role="alert" className="text-chico text-text-2">
              No pudimos revisar tu cuenta. Probá de nuevo en un rato.
            </p>
            <Button variante="secundario" tamano="sm" onClick={() => void consultar(volviendo)}>
              Reintentar
            </Button>
          </div>
        )}

        {sesion.estado === "con" && cargado.estado === "listo" && tienePro && suscripcion && (
          <ConPro suscripcion={suscripcion} alActivar={activarModoPro} alCerrar={() => onCambio(false)} alCambiar={aplicar} />
        )}

        {sesion.estado === "con" && cargado.estado === "listo" && !tienePro && (
          <>
            {volviendo && suscripcion?.estado === "pendiente" && (
              <div className="flex flex-col items-start gap-2 rounded-(--radius-card) bg-surface-2 p-4" role="status">
                <p className="text-chico">Mercado Pago todavía no nos confirmó el pago. Suele tardar unos segundos.</p>
                <button type="button" className="text-chico font-medium underline decoration-border-strong underline-offset-4" onClick={() => void consultar(true)}>
                  Volver a revisar
                </button>
              </div>
            )}
            <Pagar emailCuenta={sesion.email} />
            <Canje abiertoAlInicio={intencion === "codigo"} alCanjear={(s) => { aplicar(s); cambiarModo("pro"); toast("Código canjeado: ya estás en modo Pro"); }} />
          </>
        )}
      </div>
    </Sheet>
  );
}

function Beneficios() {
  return (
    <ul className="flex flex-col gap-3.5">
      {BENEFICIOS_PRO.map((b) => (
        <li key={b.titulo} className="flex gap-3">
          <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent" aria-hidden>
            <Check className="size-3.5" strokeWidth={2.5} />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-[15px] font-medium">{b.titulo}</p>
            <p className="text-chico text-text-2">{b.detalle}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Pagar({ emailCuenta }: { emailCuenta: string }) {
  const [email, setEmail] = useState(emailCuenta);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pagar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    const r = await llamarPro<{ linkDePago: string }>("/api/pro/suscribirse", { email: email.trim() });
    if (!r.ok) {
      setEnviando(false);
      return setError(r.error);
    }
    window.location.assign(r.datos.linkDePago);
  };

  return (
    <form onSubmit={pagar} className="flex flex-col gap-4 border-t border-border pt-5" data-testid="pagar-pro">
      <label className="flex flex-col gap-1.5">
        <span className="text-label">Mail de tu cuenta de Mercado Pago</span>
        <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={CAMPO} />
        <span className="text-micro">Tiene que ser el mail con el que entrás a Mercado Pago; si no, el pago no pasa.</span>
      </label>
      {error && (
        <p role="alert" className="text-chico text-loss">
          {error}
        </p>
      )}
      <Button type="submit" variante="primario" disabled={enviando || !email.includes("@")}>
        {enviando ? "Yendo a Mercado Pago…" : `Pagar ${pesos(pro.precioMensual, 0)} con Mercado Pago`}
      </Button>
      <p className="text-micro">
        Es un cobro mensual automático, con tarjeta o dinero en cuenta. Cancelás cuando quieras, desde acá o desde Mercado Pago, y seguís con Pro hasta el final del mes que pagaste.
      </p>
      <p className="text-micro">
        <strong className="font-semibold text-text-2">Tenés 10 días corridos para arrepentirte</strong> y te devolvemos lo que pagaste. Al pagar aceptás las{" "}
        <Link href="/legal#pro" target="_blank" className="underline underline-offset-2 hover:text-text-2">
          condiciones de Rinde Pro
        </Link>
        .
      </p>
    </form>
  );
}

function Canje({ alCanjear, abiertoAlInicio = false }: { alCanjear: (s: Suscripcion) => void; abiertoAlInicio?: boolean }) {
  const [abierto, setAbierto] = useState(abiertoAlInicio);
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canjear = async (e: FormEvent) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setEnviando(true);
    setError(null);
    const limpio = normalizarCodigo(codigo);
    const { data, error: err } = await sb.rpc("canjear_codigo", { p_codigo: limpio });
    setEnviando(false);
    if (err) return setError(mensajeCanje(err));
    const hasta = (data as { hasta: string | null }[] | null)?.[0]?.hasta ?? null;
    alCanjear({ origen: "codigo", estado: "activa", vence: hasta, mp_preapproval_id: null, codigo: limpio });
  };

  if (!abierto) {
    return (
      <button type="button" className="self-start text-chico text-text-2 underline decoration-border-strong underline-offset-4 hover:text-text" onClick={() => setAbierto(true)} data-testid="abrir-codigo">
        ¿Tenés un código promocional?
      </button>
    );
  }

  return (
    <form onSubmit={canjear} className="flex flex-col gap-3 border-t border-border pt-5" data-testid="canje-pro">
      <label className="flex flex-col gap-1.5">
        <span className="text-label">Código</span>
        <div className="flex gap-2">
          <input
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value.toUpperCase());
              setError(null);
            }}
            placeholder="RINDE-XXXX-XXXX"
            maxLength={24}
            className={`${CAMPO} tabular tracking-[0.08em]`}
            autoFocus
            data-testid="codigo-pro"
          />
          <Button type="submit" variante="secundario" disabled={enviando || codigo.trim().length < 4}>
            {enviando ? "Canjeando…" : "Canjear"}
          </Button>
        </div>
      </label>
      {error && (
        <p role="alert" className="text-chico text-loss">
          {error}
        </p>
      )}
    </form>
  );
}

function ConPro({ suscripcion: s, alActivar, alCerrar, alCambiar }: { suscripcion: Suscripcion; alActivar: () => void; alCerrar: () => void; alCambiar: (s: Suscripcion | null) => void }) {
  const { modo } = usePreferencias();
  const [confirmando, setConfirmando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detalle =
    s.origen === "codigo"
      ? s.vence === null
        ? "Te lo regalamos con un código, sin vencimiento."
        : `Te lo regalamos con un código. Lo tenés hasta el ${dia(s.vence)}.`
      : s.estado === "activa"
        ? `Se renueva solo cada mes, por ${pesos(pro.precioMensual, 0)}. Próximo cobro: el ${dia(new Date(Date.parse(s.vence!) - pro.diasDeGracia * 86_400_000))}.`
        : s.estado === "pausada"
          ? `Mercado Pago pausó la suscripción (suele ser un problema con el medio de pago). Seguís con Pro hasta el ${dia(s.vence!)}.`
          : `Cancelaste la suscripción: no se te va a cobrar más. Seguís con Pro hasta el ${dia(s.vence!)}.`;

  const cancelar = async () => {
    setCancelando(true);
    setError(null);
    const r = await llamarPro<{ suscripcion: Suscripcion | null }>("/api/pro/cancelar");
    setCancelando(false);
    if (!r.ok) return setError(r.error);
    setConfirmando(false);
    alCambiar(r.datos.suscripcion);
  };

  return (
    <div className="flex flex-col gap-5" data-testid="con-pro">
      <p className="text-[15px] text-text-2">{detalle}</p>
      {/* Con Pro ya se ve el modo Pro: pasar hace falta solo si eligió Simple. */}
      <Button variante="primario" onClick={modo === "pro" ? alCerrar : alActivar} autoFocus>
        {modo === "pro" ? "Listo" : "Pasar a modo Pro"}
      </Button>
      <div className="flex flex-col gap-4 border-t border-border pt-5">
        <p className="text-label">Qué incluye</p>
        <Beneficios />
      </div>
      {s.origen === "mercadopago" && s.estado === "activa" && !confirmando && (
        <button type="button" className="self-start text-chico text-text-2 underline decoration-border-strong underline-offset-4 hover:text-text" onClick={() => setConfirmando(true)} data-testid="baja-pro">
          Cancelar la suscripción
        </button>
      )}
      {confirmando && (
        <div className="flex flex-col gap-3 rounded-(--radius-card) border border-border p-4">
          <p className="text-chico">Dejamos de cobrarte desde el próximo mes. Seguís con Pro hasta el {dia(s.vence!)}. Para volver, te suscribís de nuevo.</p>
          {error && (
            <p role="alert" className="text-chico text-loss">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={cancelar}
              disabled={cancelando}
              className="inline-flex h-10 items-center rounded-full border border-loss px-4 text-[14px] font-medium text-loss transition-colors hover:bg-loss/10 disabled:opacity-60"
              data-testid="confirmar-baja-pro"
            >
              {cancelando ? "Cancelando…" : "Sí, cancelar"}
            </button>
            <Button variante="secundario" tamano="sm" onClick={() => setConfirmando(false)} disabled={cancelando}>
              Seguir con Pro
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
