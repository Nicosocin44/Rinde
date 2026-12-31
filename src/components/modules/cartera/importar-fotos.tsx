"use client";

import { ArrowDown, ArrowRight, Camera, ImagePlus, ShieldCheck } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/estados";
import { achicar, consultarFotos, leerFotoEnRinde, type EstadoFotos } from "@/lib/cartera/fotos/cliente";
import { FOTOS } from "@/lib/cartera/fotos/reglas";
import type { FotoLeida } from "@/lib/cartera/fotos/tenencia";
import { useSesion } from "@/lib/cuenta/sesion";
import { cn } from "@/lib/cn";

type Estado = EstadoFotos | { tipo: "cargando" };

/**
 * Fotos de lo que tenés (Rinde Pro): capturas de la pantalla del broker o fotos sacadas con el celular a la compu. Se
 * achican en el navegador y cada una va a leerse por separado, de a varias a la vez. Se eligen, se arrastran o se pegan
 * con Ctrl + V. Lo leído vuelve al panel, que lo muestra en la revisión. Si en una foto hay movimientos, también se leen.
 * `leidas`: cuántas hay ya leídas, si se están sumando más.
 */
export function ImportarFotos({ leidas = 0, alLeer, alVerPro, alSubirArchivo }: { leidas?: number; alLeer: (fotos: FotoLeida[], avisos: string[]) => void; alVerPro: () => void; alSubirArchivo?: () => void }) {
  const sesion = useSesion();
  const userId = sesion.estado === "con" ? sesion.id : null;
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);
  const [leyendo, setLeyendo] = useState<{ hechas: number; total: number } | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const camara = useRef<HTMLInputElement>(null);

  useEffect(() => {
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
    void consultarFotos().then((e) => vigente && setEstado(e));
    return () => {
      vigente = false;
    };
  }, [sesion.estado, userId, intento]);

  const quedan = estado.tipo === "listo" ? estado.quedan : null;

  async function leer(archivos: File[]) {
    const imagenes = archivos.filter((f) => f.type.startsWith("image/"));
    const notas: string[] = [];
    if (imagenes.length < archivos.length) notas.push("Acá solo leemos imágenes: el Excel o CSV de tu broker se sube en «Archivo de tus movimientos».");
    const tope = Math.min(FOTOS.porVez, quedan ?? FOTOS.porVez);
    if (imagenes.length > tope) notas.push(`Leemos ${tope} ${tope === 1 ? "foto" : "fotos"} por vez: tomamos las primeras.`);
    const elegidas = imagenes.slice(0, tope);
    if (!elegidas.length) {
      setAvisos(notas.length ? notas : ["Elegí al menos una foto."]);
      return;
    }

    setAvisos([]);
    setLeyendo({ hechas: 0, total: elegidas.length });
    const varias = elegidas.length > 1;
    const nuevas: (FotoLeida | null)[] = elegidas.map(() => null);
    const problemas: (string | null)[] = elegidas.map(() => null);
    let siguiente = 0;
    let sinCupoYa = false;
    // De a varias a la vez: una tenencia larga son muchas capturas y de a una se hace eterno. El orden se respeta.
    const turno = async () => {
      while (siguiente < elegidas.length && !sinCupoYa) {
        const i = siguiente++;
        const nombre = `Foto ${leidas + i + 1}`;
        const base64 = await achicar(elegidas[i]!);
        if (!base64) problemas[i] = `${elegidas[i]!.name}: no la pudimos abrir. Probá con una foto en JPG o PNG.`;
        else {
          const r = await leerFotoEnRinde(base64);
          // Las respuestas pueden llegar desordenadas: vale la que dice que quedan menos.
          if (r.quedan !== undefined) setEstado((e) => (e.tipo === "listo" ? { ...e, quedan: Math.min(e.quedan ?? r.quedan!, r.quedan!) } : e));
          if (!r.ok) {
            problemas[i] = varias ? `${nombre}: ${r.error}` : r.error;
            if (r.quedan === 0) sinCupoYa = true;
          } else if (!r.lectura.posiciones.length && !r.lectura.movimientos.length) {
            problemas[i] = `En ${varias ? nombre : "tu foto"} no encontramos nada para cargar${r.lectura.motivo ? `: ${r.lectura.motivo.replace(/\.$/, "")}` : ""}.`;
          } else nuevas[i] = { nombre, lectura: r.lectura };
        }
        setLeyendo((l) => l && { ...l, hechas: l.hechas + 1 });
      }
    };
    await Promise.all(Array.from({ length: Math.min(FOTOS.aLaVez, elegidas.length) }, turno));
    setLeyendo(null);
    if (entrada.current) entrada.current.value = "";
    if (camara.current) camara.current.value = "";
    notas.push(...problemas.filter((x) => x !== null));
    const leidasAhora = nuevas.filter((x) => x !== null);
    if (leidasAhora.length) alLeer(leidasAhora, notas);
    else setAvisos(notas);
  }

  const sinCupo = quedan === 0;
  const puede = estado.tipo === "listo" && leyendo === null && !sinCupo;

  // Pegar la captura (Ctrl + V) es lo más rápido en la compu: no hay que guardarla como archivo.
  const alPegar = useEffectEvent((e: ClipboardEvent) => {
    const imagenes = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!puede || !imagenes.length) return;
    e.preventDefault();
    void leer(imagenes);
  });
  useEffect(() => {
    const pegar = (e: ClipboardEvent) => alPegar(e);
    window.addEventListener("paste", pegar);
    return () => window.removeEventListener("paste", pegar);
  }, []);

  if (estado.tipo === "cargando") {
    return (
      <div className="flex flex-col gap-3" aria-busy>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  const elArchivo = alSubirArchivo && (
    <button type="button" onClick={alSubirArchivo} className="font-medium text-accent hover:underline">
      Subí el archivo de tu broker
    </button>
  );
  if (estado.tipo === "sin-sesion" || estado.tipo === "sin-pro") {
    return (
      <div className="flex flex-col gap-6" data-testid="fotos-solo-pro">
        <Explicacion />
        <Ejemplo />
        <div className="flex flex-col items-start gap-3">
          <Button variante="primario" onClick={alVerPro}>
            {estado.tipo === "sin-sesion" ? "Ingresar o hacerme Pro" : "Ver Rinde Pro"}
          </Button>
          <p className="text-chico text-text-2">Leer fotos es parte de Rinde Pro. {elArchivo && <>¿Sin Pro? {elArchivo} o cargala a mano: es gratis.</>}</p>
        </div>
      </div>
    );
  }
  if (estado.tipo === "no-disponible") return <p className="text-chico text-text-2">Cargar con fotos todavía no está disponible.</p>;
  if (estado.tipo === "error") {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-chico text-loss">
          No pudimos revisar tu plan. Probá de nuevo en un rato.
        </p>
        <Button variante="secundario" tamano="sm" onClick={() => setIntento((n) => n + 1)}>
          Reintentar
        </Button>
      </div>
    );
  }

  const alCambiar = (e: React.ChangeEvent<HTMLInputElement>) => void leer([...(e.target.files ?? [])]);
  return (
    <div className="flex flex-col gap-6" data-testid="importar-fotos">
      <Explicacion />
      <input ref={entrada} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/*" className="hidden" onChange={alCambiar} data-testid="archivo-fotos" />
      <input ref={camara} type="file" accept="image/*" capture="environment" className="hidden" onChange={alCambiar} />
      <div className="flex flex-col gap-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setArrastrando(true);
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastrando(false);
            if (puede) void leer([...e.dataTransfer.files]);
          }}
          className={cn("flex flex-col items-center gap-4 rounded-(--radius-card) border-2 border-dashed px-4 py-7 text-center transition-colors", arrastrando ? "border-accent bg-accent-soft" : "border-border-strong")}
        >
          {leyendo || sinCupo ? (
            <p className="flex min-h-24 flex-col items-center justify-center gap-1" aria-live="polite">
              <span className="font-display text-[18px] font-semibold tracking-[-0.01em]">
                {leyendo ? (leyendo.total > 1 ? `Leyendo tus fotos: ${leyendo.hechas} de ${leyendo.total}…` : "Leyendo tu foto…") : "Ya usaste las fotos de hoy"}
              </span>
              <span className="text-chico text-text-2">{leyendo ? "Tarda unos segundos." : `Mañana tenés ${estado.porDia} más.`}</span>
            </p>
          ) : (
            <>
              <div className="flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:justify-center">
                {/* La cámara, solo donde se toca con el dedo: en la compu abriría el mismo selector de archivos. */}
                <Button variante="primario" onClick={() => camara.current?.click()} className="pointer-fine:hidden" data-testid="sacar-foto">
                  <Camera strokeWidth={1.75} />
                  Sacar una foto
                </Button>
                <Button variante="primario" onClick={() => entrada.current?.click()} className="pointer-coarse:hidden" data-testid="elegir-fotos">
                  <ImagePlus strokeWidth={1.75} />
                  {leidas > 0 ? "Elegir las que faltan" : "Elegir la foto"}
                </Button>
                <Button variante="secundario" onClick={() => entrada.current?.click()} className="pointer-fine:hidden">
                  <ImagePlus strokeWidth={1.75} />
                  {leidas > 0 ? "Elegir las que faltan" : "Elegir una captura"}
                </Button>
              </div>
              <p className="text-chico text-text-2">
                <span className="pointer-coarse:hidden">
                  O pegala con <kbd className="rounded-md border border-border-strong px-1.5 py-0.5 font-sans text-[12px] font-medium text-text">Ctrl + V</kbd>, o arrastrala acá.{" "}
                </span>
                Hasta {FOTOS.porVez} por vez{quedan !== null && `; te ${quedan === 1 ? "queda 1" : `quedan ${quedan}`} hoy`}.
              </p>
            </>
          )}
        </div>
        {avisos.length > 0 && (
          <ul role="alert" className="flex flex-col gap-1 text-chico text-loss">
            {avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        )}
      </div>
      <Ejemplo />
      <p className="flex items-start gap-2 text-chico text-text-2" data-testid="aviso-fotos">
        <ShieldCheck aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" />
        <span>
          Las lee una IA: viajan a Rinde y a Anthropic, que las borra dentro de los 30 días y no las usa para entrenar. Nosotros no las guardamos. Si querés, tapá tu nombre y tu número de cuenta.
        </span>
      </p>
      {elArchivo && <p className="border-t border-border pt-4 text-chico text-text-2">La foto no dice qué día compraste cada cosa. {elArchivo} y ves cada compra, con su precio.</p>}
    </div>
  );
}

function Explicacion() {
  return (
    <p className="text-bajada-chica">
      Abrí tu broker, banco o billetera en la pantalla donde ves todo lo que tenés, y sacale una foto. Si no entra todo, sacá varias: lo repetido lo contamos una vez.
    </p>
  );
}

/** Lo que se ve en la foto y cómo queda en la cartera: un ejemplo, para entender qué hace antes de usarlo. */
function Ejemplo() {
  return (
    <figure className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr]" data-testid="ejemplo-fotos">
      <figcaption className="sr-only">Un ejemplo: lo que se ve en la foto y cómo queda en tu cartera</figcaption>
      <div className="flex flex-col gap-1 rounded-(--radius-control) border border-dashed border-border-strong px-4 py-3">
        <span className="text-chico text-text-2">En tu foto</span>
        <span className="text-[15px] font-semibold">AAPL · CEDEAR</span>
        <span className="flex justify-between gap-3 text-chico tabular-nums">
          <span className="text-text-2">Nominales</span>
          <span>10</span>
        </span>
        <span className="flex justify-between gap-3 text-chico tabular-nums">
          <span className="text-text-2">Valor inicial</span>
          <span>$ 185.000,00</span>
        </span>
      </div>
      <ArrowRight aria-hidden strokeWidth={1.5} className="hidden size-4 self-center justify-self-center text-text-3 sm:block" />
      <ArrowDown aria-hidden strokeWidth={1.5} className="size-4 justify-self-center text-text-3 sm:hidden" />
      <div className="flex flex-col gap-1 rounded-(--radius-control) bg-surface-2 px-4 py-3">
        <span className="text-chico text-text-2">En tu cartera</span>
        <span className="text-[15px] font-semibold">
          Apple <span className="font-normal text-text-2">AAPL</span>
        </span>
        <span className="flex justify-between gap-3 text-chico tabular-nums">
          <span className="text-text-2">Tenés</span>
          <span>10 a $ 18.500 c/u</span>
        </span>
        <span className="flex justify-between gap-3 text-chico tabular-nums">
          <span className="text-text-2">Te costó</span>
          <span>$ 185.000</span>
        </span>
      </div>
    </figure>
  );
}
