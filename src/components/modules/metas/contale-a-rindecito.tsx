"use client";

import { ArrowUp, ChevronDown } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Monograma } from "@/components/modules/rindecito/monograma";
import { Button } from "@/components/ui/button";
import type { Meta } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { porcentaje } from "@/lib/format";
import type { MetaContada } from "@/lib/metas/contada";
import { aInstrumento, paraElPlan } from "@/lib/metas/donde";
import { recordarLugar, useLugarRecordado } from "@/lib/metas/lugar-guardado";
import { SIN_INVERTIR } from "@/lib/metas/instrumentos";
import { abrirPro } from "@/lib/pro/cliente";
import type { TurnoCharla } from "@/lib/rindecito/cliente";
import { RINDECITO } from "@/lib/rindecito/reglas";
import { CuentaDeRindecito } from "./cuenta-de-rindecito";
import { OpcionesDeLugar } from "./elegir-lugar";
import type { DatosDeHoy } from "./tipos";

// Con esto viene Supabase: se descarga cuando alguien toca el campo, no al abrir la página.
const cargarCliente = () => import("@/lib/rindecito/cliente");
const Respuesta = dynamic(() => import("@/components/modules/rindecito/respuesta").then((m) => m.Respuesta));

/** Frases para arrancar: al tocarlas se escriben en el campo y se pueden cambiar. Con espacio duro entre "$" y el número. */
const FRASES = [
  "Un viaje a Brasil en 8 meses. Cuesta US$\u00a0800 y ya junté US$\u00a0200.",
  "El anticipo de un auto: $\u00a012.000.000 en un año y medio.",
  "Un fondo de emergencia de $\u00a0900.000 en 6 meses.",
];

const OTRO = "otro";

type Aviso = { texto: string; pro?: "sin-sesion" | "sin-pro" };

/**
 * "Contale tu meta a Rindecito": la persona la escribe como se la contaría a alguien y todo pasa acá, sin abrir el chat.
 * Rindecito solo entiende el texto (o pregunta lo que falta); la cuenta la hace la página, con la tasa del lugar donde
 * pone la plata, y de la misma tarjeta se guarda. Es de Rinde Pro: sin Pro lo dice y lo escrito queda.
 */
export function ContaleARindecito({
  datos,
  onCuenta,
  onGuardar,
  onAMano,
}: {
  datos: DatosDeHoy;
  /** true cuando la cuenta está a la vista. */
  onCuenta: (hay: boolean) => void;
  onGuardar: (m: Meta) => Promise<void>;
  /** Sigue en el formulario, con lo que ya se sabe de la meta. */
  onAMano: (inicial: Partial<Meta>) => void;
}) {
  const { lugares } = datos;
  const [texto, setTexto] = useState("");
  const [charla, setCharla] = useState<TurnoCharla[]>([]);
  const [pensando, setPensando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [contada, setContada] = useState<MetaContada | null>(null);
  const lugar = useLugarRecordado(lugares);
  const [noEsta, setNoEsta] = useState(false);
  const propio = lugar && lugar.id !== SIN_INVERTIR.id && !lugares.some((l) => l.id === lugar.id) ? lugar : null;
  const elegirLugar = (v: string) => {
    setNoEsta(v === OTRO);
    if (v === OTRO || v === propio?.id) return;
    const l = lugares.find((x) => x.id === v);
    recordarLugar(l ? aInstrumento(l) : v === SIN_INVERTIR.id ? SIN_INVERTIR : null);
  };
  const campo = useRef<HTMLTextAreaElement>(null);
  const enCurso = useRef<AbortController | null>(null);
  useEffect(() => () => enCurso.current?.abort(), []);

  const enviar = async () => {
    const t = texto.trim();
    if (!t || pensando) return;
    const anterior = charla;
    const nueva: TurnoCharla[] = [...charla, { rol: "usuario", texto: t }];
    const pedido = new AbortController();
    enCurso.current = pedido;
    setCharla(nueva);
    setTexto("");
    setAviso(null);
    setPensando(true);
    const r = await cargarCliente()
      .then((m) => m.contarMeta(nueva, pedido.signal))
      .catch(() => ({ ok: false as const, error: "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.", acceso: undefined }));
    if (pedido.signal.aborted) return;
    setPensando(false);
    if (!r.ok) {
      // Lo escrito vuelve al campo, para probar de nuevo sin escribirlo otra vez.
      setCharla(anterior);
      setTexto(t);
      setAviso(r.acceso ? { texto: "Rindecito es parte de Rinde Pro. Lo que escribiste queda acá.", pro: r.acceso } : { texto: r.error });
    } else if ("meta" in r) {
      setContada(r.meta);
      onCuenta(true);
    } else {
      setCharla([...nueva, { rol: "rindecito", texto: r.texto, firma: r.firma }]);
      if (r.quedan === 0) setAviso({ texto: "Esa fue tu última pregunta de hoy. Podés terminar de armarla a mano." });
      campo.current?.focus({ preventScroll: true });
    }
  };
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void enviar();
    }
  };
  const deCero = () => {
    flushSync(() => {
      setContada(null);
      setCharla([]);
      onCuenta(false);
    });
    campo.current?.focus();
  };

  if (contada)
    return (
      // El mismo nombre que la tarjeta de una meta: al guardarla, esta se transforma en esa.
      <section aria-labelledby="contale-titulo" data-rindecito-aca style={{ viewTransitionName: "meta-abierta" }} className="pizarra rounded-(--radius-panel) bg-bg p-5 sm:p-7">
        <CuentaDeRindecito contada={contada} elegido={noEsta ? null : lugar} datos={datos} onGuardar={onGuardar} onCambiar={onAMano} onOtra={deCero} />
        <p className="mt-2 text-chico text-text-2">Es una cuenta, no una recomendación.</p>
      </section>
    );

  const empezada = charla.length > 0;
  return (
    <section aria-labelledby="contale-titulo" data-rindecito-aca className="pizarra rounded-(--radius-panel) bg-bg p-5 max-[339px]:p-4 sm:p-7">
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-11 shrink-0 max-[339px]:hidden items-center justify-center rounded-full bg-inverse text-on-inverse">
          <Monograma className="-mt-0.5 text-[23px]" />
        </span>
        <div className="min-w-0">
          <h2 id="contale-titulo" className="text-h3">
            Contale tu meta a Rindecito
          </h2>
          <p className="text-chico max-[339px]:hidden">Con tus palabras. Te dice cuánto poner por mes.</p>
        </div>
      </div>

      {empezada && (
        <ol aria-label="Lo que le contaste a Rindecito" className="mt-5 flex flex-col gap-4">
          {charla.map((t, i) => (
            <li key={i} className={t.rol === "usuario" ? "self-end" : undefined}>
              {t.rol === "usuario" ? (
                <p className="ml-10 rounded-(--radius-card) rounded-br-[4px] bg-surface-2 px-4 py-2.5 text-[15px] leading-6 break-words whitespace-pre-wrap">{t.texto}</p>
              ) : (
                <Respuesta texto={t.texto} />
              )}
            </li>
          ))}
        </ol>
      )}
      <p role="status" className={cn("text-[15px] leading-6", pensando && "mt-4")}>
        {pensando && "Haciendo la cuenta…"}
      </p>

      <form
        className="mt-5 flex scroll-mt-24 scroll-mb-28 flex-col rounded-(--radius-card) border border-border-strong bg-surface p-1.5 max-[339px]:mt-3 outline-2 outline-transparent has-[textarea:focus]:outline-text"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar();
        }}
      >
        <label htmlFor="contale-meta" className="sr-only">
          {empezada ? "Tu respuesta" : "Tu meta"}
        </label>
        <textarea
          id="contale-meta"
          ref={campo}
          rows={2}
          value={texto}
          maxLength={RINDECITO.largoPregunta}
          onFocus={(e) => {
            void cargarCliente();
            // Si la barra de abajo tapa la lista o la flecha, la caja sube lo justo.
            e.currentTarget.form?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          }}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          placeholder={pensando ? "" : empezada ? "Contestale acá" : "Qué querés, cuánto cuesta y para cuándo"}
          enterKeyHint="send"
          className="field-sizing-content max-h-40 min-h-18 w-full resize-none bg-transparent px-2.5 py-2.5 text-[16px] leading-6 text-text outline-none placeholder:text-text-3"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="relative min-w-0">
            <select
              aria-label="Dónde ponés la plata"
              aria-describedby={noEsta ? "contale-otro" : undefined}
              value={noEsta ? OTRO : (lugar?.id ?? "")}
              onChange={(e) => elegirLugar(e.target.value)}
              className={cn("h-11 w-full appearance-none truncate rounded-(--radius-control) bg-surface-2 pr-10 pl-4 text-[16px] max-[299px]:pr-8 max-[299px]:pl-3 max-[299px]:text-[14px] outline-none focus-visible:outline-2 focus-visible:outline-text", lugar || noEsta ? "font-medium text-text" : "text-text-2")}
            >
              <option value="">Billetera o broker</option>
              {propio && (
                <option value={propio.id}>
                  {propio.nombre} · {porcentaje(propio.tea, 1)}
                </option>
              )}
              <option value={SIN_INVERTIR.id}>{SIN_INVERTIR.nombre}</option>
              <option value={OTRO}>No está en la lista</option>
              <OpcionesDeLugar lugares={paraElPlan(lugares)} />
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2" strokeWidth={2} />
          </div>
          <button
            type="submit"
            aria-label={empezada ? "Contestarle a Rindecito" : "Contársela a Rindecito"}
            disabled={!texto.trim() || pensando}
            className="presionable inline-flex size-11 shrink-0 items-center justify-center rounded-(--radius-control) bg-inverse text-on-inverse disabled:opacity-30"
          >
            <ArrowUp className="size-[18px]" strokeWidth={2} />
          </button>
        </div>
      </form>
      {aviso && (
        <div role="alert" className="mt-3 flex flex-col items-start gap-3">
          <p className={cn("text-chico font-medium", !aviso.pro && "text-loss")}>{aviso.texto}</p>
          {aviso.pro && (
            <Button variante="primario" onClick={abrirPro}>
              {aviso.pro === "sin-sesion" ? "Ingresar o hacerme Pro" : "Ver Rinde Pro"}
            </Button>
          )}
        </div>
      )}
      {noEsta && (
        <p id="contale-otro" className="mt-2 text-chico">
          Escribí arriba el nombre y cuánto te paga por año. La cuenta sale de ahí.
        </p>
      )}
      {!empezada && (
        <>
          <p id="contale-frases" className="mt-5 text-chico font-medium">
            O arrancá con una de estas
          </p>
          <ul aria-labelledby="contale-frases" className="mt-1 flex flex-col">
            {FRASES.map((f) => (
              <li key={f} className="border-b border-border last:border-0">
                <button
                  type="button"
                  onClick={() => {
                    setTexto(f);
                    campo.current?.focus();
                  }}
                  className="flex min-h-12 w-full items-center py-2.5 text-left font-display text-[16px] leading-[22px] font-medium tracking-[-0.008em] text-pretty underline-offset-4 hover:underline"
                >
                  “{f}”
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-chico text-text-2">{!aviso?.pro && "Rindecito es parte de Rinde Pro. "}Es una cuenta, no una recomendación.</p>
    </section>
  );
}
