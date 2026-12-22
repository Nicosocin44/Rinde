"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/estados";
import { Sheet } from "@/components/ui/sheet";
import { useSesion } from "@/lib/cuenta/sesion";
import { abrirPro } from "@/lib/pro/cliente";
import type { PedidoRindecito } from "@/lib/rindecito/abrir";
import { consultarEstado, guardarCharla, leerCharla, preguntar, type EstadoRindecito, type TurnoCharla } from "@/lib/rindecito/cliente";
import { bloques, type Pedazo } from "@/lib/rindecito/formato";
import { DISCLAIMER_RINDECITO, RINDECITO } from "@/lib/rindecito/reglas";
import { cn } from "@/lib/cn";
import { Monograma } from "./monograma";

const SUGERENCIAS = [
  "¿Dónde rinden más $ 1.000.000 a 30 días?",
  "¿Cuánto está el dólar MEP?",
  "¿Qué es una LECAP?",
  "¿Cómo le fue a GGAL en el último año?",
];

type Estado = EstadoRindecito | { tipo: "cargando" };

export function PanelRindecito({ abierto, onCambio, pedido = null }: { abierto: boolean; onCambio: (a: boolean) => void; pedido?: PedidoRindecito | null }) {
  const sesion = useSesion();
  const userId = sesion.estado === "con" ? sesion.id : null;
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [charla, setCharla] = useState<TurnoCharla[]>([]);
  const [deQuien, setDeQuien] = useState<string | null>(null);
  const [entrada, setEntrada] = useState("");
  const [enCurso, setEnCurso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const final = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  // La charla guardada es de quien tiene la sesión: si cambia la cuenta, se empieza de cero.
  if (userId !== deQuien) {
    setDeQuien(userId);
    setCharla(userId ? leerCharla(userId) : []);
  }

  // Cada vez que se abre: si puede usarlo y cuántas le quedan.
  useEffect(() => {
    if (!abierto) return;
    if (sesion.estado === "cargando") return;
    if (sesion.estado === "no-disponible") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sin cuentas no hay a quién preguntarle
      setEstado({ tipo: "no-disponible" });
      return;
    }
    if (sesion.estado === "sin") {
      setEstado({ tipo: "sin-sesion" });
      return;
    }
    let vigente = true;
    void consultarEstado().then((e) => vigente && setEstado(e));
    return () => {
      vigente = false;
    };
  }, [abierto, sesion.estado, userId, intento]);

  useEffect(() => {
    if (userId && enCurso === null) guardarCharla(userId, charla);
  }, [userId, charla, enCurso]);

  // Mientras se escribe la respuesta, el final de la charla queda a la vista.
  useLayoutEffect(() => {
    if (abierto) final.current?.scrollIntoView({ block: "end" });
  }, [abierto, charla, enCurso]);

  const preguntas = charla.filter((t) => t.rol === "usuario").length;
  const quedan = estado.tipo === "listo" ? estado.quedan : null;
  const sinCupo = quedan === 0;
  const charlaLlena = preguntas >= RINDECITO.preguntasPorCharla;
  const puedeEscribir = estado.tipo === "listo" && !sinCupo && !charlaLlena;

  /** Manda una pregunta. `base` es la charla a la que se suma (vacía para empezar una nueva). */
  async function enviar(texto: string, base: TurnoCharla[] = charla) {
    const pregunta = texto.trim().slice(0, RINDECITO.largoPregunta);
    const llena = base.filter((t) => t.rol === "usuario").length >= RINDECITO.preguntasPorCharla;
    if (!pregunta || enCurso !== null || estado.tipo !== "listo" || sinCupo || llena || !userId) return;
    const anterior = charla;
    const conPregunta: TurnoCharla[] = [...base, { rol: "usuario", texto: pregunta }];
    setCharla(conPregunta);
    setEntrada("");
    setError(null);
    setEnCurso("");
    const r = await preguntar(conPregunta, setEnCurso);
    if (r.ok) {
      setCharla([...conPregunta, { rol: "rindecito", texto: r.texto, firma: r.firma }]);
    } else {
      // La pregunta vuelve al campo, para probar de nuevo sin escribirla otra vez.
      setCharla(anterior);
      setEntrada(pregunta);
      setError(r.error);
    }
    if (r.quedan !== undefined) setEstado((e) => (e.tipo === "listo" ? { ...e, quedan: r.quedan! } : e));
    setEnCurso(null);
  }

  // Una pregunta que llegó desde otra página (por ejemplo, "Contale tu meta"). Se atiende una sola vez, cuando ya se
  // sabe si puede preguntar: si puede, sale sola (en una charla nueva si la de ahora está llena); si no (sin sesión,
  // sin Pro o sin preguntas hoy), queda escrita en el campo para cuando pueda.
  const atendido = useRef(0);
  useEffect(() => {
    if (!pedido || pedido.n === atendido.current || !abierto) return;
    if (estado.tipo === "cargando" || enCurso !== null) return;
    atendido.current = pedido.n;
    const texto = pedido.texto;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- responde una sola vez a un pedido que llega de otra página (un evento de afuera)
    if (estado.tipo === "listo" && !sinCupo) void enviar(texto, charlaLlena ? [] : charla);
    else setEntrada(texto);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando llega un pedido o cambia el estado; enviar lee la charla de este render
  }, [pedido, abierto, estado.tipo, enCurso]);

  function nuevaCharla() {
    setCharla([]);
    setError(null);
    campo.current?.focus();
  }

  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void enviar(entrada);
    }
  };

  const verPro = () => {
    onCambio(false);
    abrirPro();
  };

  const pie =
    estado.tipo !== "listo" ? undefined : (
      <div>
        {error && (
          <p role="alert" className="mb-2 text-chico text-loss">
            {error}
          </p>
        )}
        {sinCupo ? (
          <p className="py-2 text-chico text-text-2">
            Usaste tus {estado.porDia} preguntas de hoy. Mañana tenés {estado.porDia}&nbsp;más.
          </p>
        ) : charlaLlena ? (
          <div className="flex items-center justify-between gap-3 py-1">
            <p className="text-chico text-text-2">Esta charla llegó a {RINDECITO.preguntasPorCharla} preguntas.</p>
            <Button variante="primario" tamano="sm" onClick={nuevaCharla}>
              Nueva charla
            </Button>
          </div>
        ) : (
          <form
            className="flex items-end gap-2 rounded-[22px] border border-border-strong bg-surface py-1.5 pr-1.5 pl-4 focus-within:border-text-3"
            onSubmit={(e) => {
              e.preventDefault();
              void enviar(entrada);
            }}
          >
            <label htmlFor="rindecito-pregunta" className="sr-only">
              Tu pregunta
            </label>
            <textarea
              ref={campo}
              id="rindecito-pregunta"
              rows={1}
              value={entrada}
              maxLength={RINDECITO.largoPregunta}
              onChange={(e) => setEntrada(e.target.value)}
              onKeyDown={alTeclear}
              placeholder="Preguntale a Rindecito"
              enterKeyHint="send"
              className="field-sizing-content max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2 text-[16px] leading-6 text-text outline-none placeholder:text-text-3 lg:text-[15px]"
            />
            <button
              type="submit"
              aria-label="Enviar"
              disabled={!entrada.trim() || enCurso !== null}
              className="presionable inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-inverse text-on-inverse disabled:opacity-30"
            >
              <ArrowUp className="size-[18px]" strokeWidth={2} />
            </button>
          </form>
        )}
        <p className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-micro text-text-3">
          <span>{DISCLAIMER_RINDECITO}</span>
          {quedan !== null && !sinCupo && (
            <span className="tabular-nums">
              {entrada.length > RINDECITO.largoPregunta - 100
                ? `${entrada.length}/${RINDECITO.largoPregunta}`
                : `Te ${quedan === 1 ? "queda 1 pregunta" : `quedan ${quedan} preguntas`} hoy`}
            </span>
          )}
        </p>
      </div>
    );

  return (
    <Sheet
      abierto={abierto}
      onCambio={onCambio}
      titulo="Rindecito"
      descripcion="El asistente de Rinde Pro, con los números de hoy."
      accion={
        estado.tipo === "listo" && charla.length > 0 && enCurso === null && !charlaLlena ? (
          <button type="button" onClick={nuevaCharla} className="h-10 rounded-(--radius-control) px-3 text-chico font-medium text-text-2 hover:bg-surface-2 hover:text-text">
            Nueva charla
          </button>
        ) : undefined
      }
      pie={pie}
    >
      <div className="flex min-h-[52dvh] flex-col lg:min-h-full">
        {estado.tipo === "cargando" && <Cargando />}
        {(estado.tipo === "sin-sesion" || estado.tipo === "sin-pro") && <SoloPro sinSesion={estado.tipo === "sin-sesion"} onVerPro={verPro} />}
        {estado.tipo === "no-disponible" && <Aviso titulo="Rindecito no está disponible por ahora." texto="Volvé a probar en un rato." />}
        {estado.tipo === "error" && (
          <Aviso titulo="No pudimos conectarnos con Rindecito." texto="Revisá tu conexión y probá de nuevo.">
            <Button variante="secundario" tamano="sm" onClick={() => {
                setEstado({ tipo: "cargando" });
                setIntento((n) => n + 1);
              }} className="mt-5">
              Probar de nuevo
            </Button>
          </Aviso>
        )}
        {estado.tipo === "listo" &&
          (charla.length === 0 && enCurso === null ? (
            <Bienvenida onElegir={(s) => void enviar(s)} activa={puedeEscribir} />
          ) : (
            <ol className="flex flex-col gap-6 pt-2 pb-2" aria-label="Charla con Rindecito">
              {charla.map((t, i) => (
                <li key={i} className={t.rol === "usuario" ? "self-end" : undefined}>
                  {t.rol === "usuario" ? <Pregunta texto={t.texto} /> : <Respuesta texto={t.texto} onIr={() => onCambio(false)} />}
                </li>
              ))}
              {enCurso !== null && (
                <li aria-live="polite" aria-busy="true">
                  {enCurso === "" ? <p className="text-[15px] text-text-3">Buscando los datos…</p> : <Respuesta texto={enCurso} onIr={() => onCambio(false)} />}
                </li>
              )}
            </ol>
          ))}
        <div ref={final} />
      </div>
    </Sheet>
  );
}

function Pregunta({ texto }: { texto: string }) {
  return <p className="ml-10 rounded-[20px] rounded-br-md bg-surface-2 px-4 py-2.5 text-[15px] leading-6 break-words whitespace-pre-wrap text-text">{texto}</p>;
}

function Respuesta({ texto, onIr }: { texto: string; onIr: () => void }) {
  return (
    <div className="flex flex-col gap-3 text-[15px] leading-6 text-text">
      {bloques(texto).map((b, i) =>
        b.tipo === "parrafo" ? (
          <p key={i} className="break-words">
            <Pedazos pedazos={b.pedazos} onIr={onIr} />
          </p>
        ) : (
          <ListaRespuesta key={i} ordenada={b.ordenada} items={b.items} onIr={onIr} />
        ),
      )}
    </div>
  );
}

function ListaRespuesta({ ordenada, items, onIr }: { ordenada: boolean; items: Pedazo[][]; onIr: () => void }) {
  const Lista = ordenada ? "ol" : "ul";
  return (
    <Lista className={cn("flex flex-col gap-1.5 pl-5", ordenada ? "list-decimal" : "list-disc marker:text-text-3")}>
      {items.map((it, i) => (
        <li key={i} className="pl-1 break-words">
          <Pedazos pedazos={it} onIr={onIr} />
        </li>
      ))}
    </Lista>
  );
}

function Pedazos({ pedazos, onIr }: { pedazos: Pedazo[]; onIr: () => void }) {
  return pedazos.map((p, i) => (
    <Fragment key={i}>
      {p.tipo === "texto" ? (
        p.texto
      ) : p.tipo === "negrita" ? (
        <strong className="font-semibold tabular-nums">{p.texto}</strong>
      ) : (
        <Link href={p.ruta} onClick={onIr} className="font-medium underline decoration-border-strong underline-offset-[3px] hover:decoration-text">
          {p.ruta}
        </Link>
      )}
    </Fragment>
  ));
}

function Bienvenida({ onElegir, activa }: { onElegir: (s: string) => void; activa: boolean }) {
  return (
    <div className="flex flex-1 flex-col pt-4">
      <Monograma className="text-[40px] text-text" />
      <h3 className="mt-5 text-h3">¿Qué querés saber hoy?</h3>
      <p className="mt-1.5 max-w-sm text-chico text-text-2">Te contesto con los números de Rinde: el dólar, las tasas en pesos, bonos, acciones, CEDEARs y cripto.</p>
      <ul className="mt-6 flex flex-col items-start gap-2" aria-label="Preguntas para empezar">
        {SUGERENCIAS.map((s) => (
          <li key={s}>
            <button
              type="button"
              disabled={!activa}
              onClick={() => onElegir(s)}
              className="presionable min-h-10 disabled:pointer-events-none disabled:opacity-40 rounded-(--radius-control) border border-border px-4 py-2 text-left text-chico text-text hover:border-border-strong hover:bg-surface-2"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SoloPro({ sinSesion, onVerPro }: { sinSesion: boolean; onVerPro: () => void }) {
  return (
    <div className="flex flex-1 flex-col pt-4">
      <Monograma className="text-[40px] text-text" />
      <h3 className="mt-5 text-h3">Rindecito es parte de Rinde Pro.</h3>
      <p className="mt-1.5 max-w-sm text-chico text-text-2">
        Preguntale dónde rinde más tu plata, cuánto está el MEP o qué es una LECAP, y te contesta con los números del día y la cuenta a la vista.
      </p>
      <div className="mt-7">
        <Button variante="primario" tamano="md" onClick={onVerPro}>
          {sinSesion ? "Ingresar o hacerme Pro" : "Ver Rinde Pro"}
        </Button>
      </div>
    </div>
  );
}

function Aviso({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col pt-4">
      <h3 className="text-h3">{titulo}</h3>
      <p className="mt-1.5 text-chico text-text-2">{texto}</p>
      {children && <div>{children}</div>}
    </div>
  );
}

/** Misma forma que la bienvenida. */
function Cargando() {
  return (
    <div className="flex flex-1 flex-col pt-4" aria-busy="true" aria-label="Cargando">
      <Skeleton className="size-10 rounded-full" />
      <Skeleton className="mt-5 h-6 w-56" />
      <Skeleton className="mt-2.5 h-4 w-72 max-w-full" />
      <div className="mt-6 flex flex-col gap-2">
        {[64, 52, 40, 60].map((w) => (
          <Skeleton key={w} className="h-10 rounded-(--radius-control)" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}
