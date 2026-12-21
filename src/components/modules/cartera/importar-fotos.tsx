"use client";

import { ArrowDown, ArrowRight, Check, ImagePlus, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/estados";
import { achicar, consultarFotos, leerFotoEnRinde, type EstadoFotos } from "@/lib/cartera/fotos/cliente";
import { filasDeLectura } from "@/lib/cartera/fotos/lectura";
import { FOTOS } from "@/lib/cartera/fotos/reglas";
import { useSesion } from "@/lib/cuenta/sesion";
import { cn } from "@/lib/cn";

/** Una captura leída, como filas de nuestra planilla, con lo que hay que revisar de cada fila. */
export type FotoLeida = { nombre: string; filas: string[][]; dudas: string[] };

type Estado = EstadoFotos | { tipo: "cargando" };

/**
 * Subir capturas de las operaciones (Rinde Pro): se eligen capturas, se achican en el navegador y cada una va a
 * leerse por separado. Lo leído vuelve a la pantalla de importar, que lo muestra en la misma vista previa.
 * En pantalla se llaman "capturas" (es lo que la gente saca); en el código, "fotos".
 */
export function ImportarFotos({ alLeer, alVerPro }: { alLeer: (fotos: FotoLeida[], avisos: string[]) => void; alVerPro: () => void }) {
  const sesion = useSesion();
  const userId = sesion.estado === "con" ? sesion.id : null;
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);
  const [leyendo, setLeyendo] = useState<{ actual: number; total: number } | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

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
    if (imagenes.length < archivos.length) notas.push("Acá solo leemos imágenes: los archivos de tu broker se suben desde su opción.");
    const tope = Math.min(FOTOS.porVez, quedan ?? FOTOS.porVez);
    if (imagenes.length > tope) notas.push(`Leemos ${tope} ${tope === 1 ? "captura" : "capturas"} por vez: tomamos las primeras.`);
    const elegidas = imagenes.slice(0, tope);
    if (!elegidas.length) {
      setAvisos(notas.length ? notas : ["Elegí al menos una captura."]);
      return;
    }

    setAvisos([]);
    const leidas: FotoLeida[] = [];
    for (const [i, archivo] of elegidas.entries()) {
      const nombre = elegidas.length > 1 ? `Captura ${i + 1}` : "tu captura";
      setLeyendo({ actual: i + 1, total: elegidas.length });
      const base64 = await achicar(archivo);
      if (!base64) {
        notas.push(`${archivo.name}: no la pudimos abrir. Probá con una captura de pantalla (JPG o PNG).`);
        continue;
      }
      const r = await leerFotoEnRinde(base64);
      if (r.quedan !== undefined) setEstado((e) => (e.tipo === "listo" ? { ...e, quedan: r.quedan! } : e));
      if (!r.ok) {
        notas.push(elegidas.length > 1 ? `${nombre}: ${r.error}` : r.error);
        if (r.quedan === 0) break;
        continue;
      }
      if (!r.lectura.movimientos.length) {
        notas.push(`En ${nombre} no encontramos operaciones${r.lectura.motivo ? `: ${r.lectura.motivo.replace(/\.$/, "")}` : ""}.`);
        continue;
      }
      leidas.push({ nombre, ...filasDeLectura(r.lectura.movimientos) });
    }
    setLeyendo(null);
    if (entrada.current) entrada.current.value = "";
    if (leidas.length) alLeer(leidas, notas);
    else setAvisos(notas);
  }

  if (estado.tipo === "cargando") {
    return (
      <div className="flex flex-col gap-3" aria-busy>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }
  if (estado.tipo === "sin-sesion" || estado.tipo === "sin-pro") {
    return (
      <div className="flex flex-col gap-5" data-testid="fotos-solo-pro">
        <Explicacion />
        <Ejemplo />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variante="primario" tamano="sm" onClick={alVerPro}>
            {estado.tipo === "sin-sesion" ? "Ingresar o hacerme Pro" : "Ver Rinde Pro"}
          </Button>
          <span className="text-chico text-text-2">Subir capturas es parte de Rinde Pro.</span>
        </div>
      </div>
    );
  }
  if (estado.tipo === "no-disponible") return <p className="text-chico text-text-2">Subir capturas todavía no está disponible.</p>;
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

  const sinCupo = quedan === 0;
  return (
    <div className="flex flex-col gap-5" data-testid="importar-fotos">
      <Explicacion />
      <Ejemplo />
      <ul className="flex flex-col gap-2 text-chico text-text-2">
        <li className="flex gap-2">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-text" />
          <span>
            <span className="font-medium text-text">Sirven</span> la pantalla de movimientos u operaciones, o el comprobante de cada compra o venta.
          </span>
        </li>
        <li className="flex gap-2">
          <X aria-hidden className="mt-0.5 size-4 shrink-0 text-text-3" />
          <span>
            <span className="font-medium text-text">No sirve</span> la de tenencia o saldos: no dice cuándo compraste ni a qué precio.
          </span>
        </li>
      </ul>
      <div className="flex items-start gap-2.5 rounded-(--radius-card) bg-surface-2 px-3.5 py-3 text-chico text-text-2" data-testid="aviso-fotos">
        <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
        <p>
          <span className="font-medium text-text">Las capturas las lee una IA:</span> viajan a Rinde y a Anthropic, que las borra dentro de los 30 días y no las usa para entrenar. Nosotros no las guardamos.
          Si querés, recortá tu nombre o tu número de cuenta antes de subirlas.
        </p>
      </div>
      <input
        ref={entrada}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/heic,image/*"
        className="hidden"
        onChange={(e) => void leer([...(e.target.files ?? [])])}
        data-testid="archivo-fotos"
      />
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          void leer([...e.dataTransfer.files]);
        }}
        disabled={leyendo !== null || sinCupo}
        data-testid="elegir-fotos"
        className={cn(
          "flex flex-col items-center gap-1.5 rounded-(--radius-card) border-2 border-dashed px-4 py-7 text-center transition-colors disabled:opacity-70",
          arrastrando ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong",
        )}
      >
        <ImagePlus aria-hidden className="mb-1 size-6 text-accent" />
        <span className="text-[15px] font-medium" aria-live="polite">
          {leyendo
            ? leyendo.total > 1
              ? `Leyendo la captura ${leyendo.actual} de ${leyendo.total}…`
              : "Leyendo tu captura…"
            : sinCupo
              ? "Ya usaste las capturas de hoy"
              : "Elegí tus capturas"}
        </span>
        <span className="text-chico text-text-2">
          {leyendo ? (
            "Tarda unos segundos por captura."
          ) : sinCupo ? (
            `Mañana tenés ${estado.porDia} más.`
          ) : (
            <>
              <span className="hidden sm:inline">O arrastralas acá. </span>Hasta {FOTOS.porVez} por vez.
            </>
          )}
        </span>
        {!leyendo && !sinCupo && (
          <span className="text-micro">{quedan !== null ? `Te ${quedan === 1 ? "queda 1" : `quedan ${quedan}`} hoy.` : `Hasta ${estado.porDia} por día.`}</span>
        )}
      </button>
      {avisos.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 text-chico text-loss">
          {avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Explicacion() {
  return (
    <p className="text-chico text-text-2">
      <span className="font-medium text-text">Abrí la app de tu broker, banco o billetera en la pantalla de movimientos y sacale captura.</span> De cada compra, venta, depósito o cobro leemos la fecha, el
      activo, la cantidad y el precio. Antes de sumar, revisás todo.
    </p>
  );
}

/** Lo que se ve en una captura y cómo queda en la cartera: un ejemplo, para entender qué hace antes de usarlo. */
function Ejemplo() {
  return (
    <figure className="flex flex-col gap-2" data-testid="ejemplo-fotos">
      <figcaption className="text-micro text-text-3">Por ejemplo:</figcaption>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <div className="flex flex-col gap-0.5 rounded-[10px] border border-dashed border-border-strong px-3 py-2.5">
          <span className="text-micro text-text-3">En tu captura</span>
          <span className="flex justify-between gap-3 text-micro text-text-2">
            <span>15/12</span>
            <span>Concertada</span>
          </span>
          <span className="text-chico font-medium">Compra · AAPL CEDEAR</span>
          <span className="text-micro tabular-nums text-text-2">10 a $ 18.500,00</span>
        </div>
        <ArrowRight aria-hidden className="hidden size-4 self-center justify-self-center text-text-3 sm:block" />
        <ArrowDown aria-hidden className="size-4 justify-self-center text-text-3 sm:hidden" />
        <div className="flex flex-col gap-0.5 rounded-[10px] border border-border bg-surface-2 px-3 py-2.5">
          <span className="text-micro text-text-3">En tu cartera</span>
          <span className="text-chico font-medium">
            Compra · Apple <span className="text-text-3">AAPL</span>
          </span>
          <span className="text-micro tabular-nums text-text-2">10 a $ 18.500 · 15 dic 2026</span>
        </div>
      </div>
    </figure>
  );
}
