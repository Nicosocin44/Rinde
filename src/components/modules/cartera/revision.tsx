"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { divisorPrecio, esCuenta } from "@/lib/calculos/cartera";
import type { ImportacionArchivos } from "@/lib/cartera/brokers";
import type { Desde } from "@/lib/cartera/fotos/tenencia";
import type { EstadoFila, FilaImportada } from "@/lib/cartera/importar";
import { dinero, fechaCorta, numero } from "@/lib/format";
import { cn } from "@/lib/cn";
import { MOV } from "./movimientos";
import { LogoActivo, precioUnitario } from "./partes";

/** Lo que se entendió de los archivos o las fotos, antes de guardar: qué se suma, qué hay que mirar y qué queda afuera. */

type Lista = Extract<ImportacionArchivos, { ok: true }>;

const MARCA: Record<EstadoFila, { texto: string; clase: string }> = {
  lista: { texto: "", clase: "" },
  aviso: { texto: "Miralo", clase: "text-warn" },
  repetida: { texto: "Ya está", clase: "text-text-2" },
  ejemplo: { texto: "Es un ejemplo", clase: "text-text-2" },
  error: { texto: "No se entiende", clase: "text-loss" },
  omitida: { texto: "", clase: "" },
};

/** Identifica una fila aunque vengan varios archivos (cada uno numera las suyas desde 1). */
export const claveFila = (f: FilaImportada) => `${f.archivo ?? ""}#${f.n}`;
/** Las que vienen tildadas: lo que ya está en la cartera se puede sumar igual, pero hay que elegirlo. */
export const deEntrada = (f: FilaImportada) => (f.estado === "lista" || f.estado === "aviso") && f.movimiento !== null;
export const seleccionable = (f: FilaImportada) => (f.estado === "lista" || f.estado === "aviso" || f.estado === "repetida") && f.movimiento !== null;
/** Las que quedan plegadas: no se suman, y no hay nada que corregir. */
const deLado = (f: FilaImportada) => f.estado === "omitida" || f.estado === "repetida" || f.estado === "ejemplo";

/** "12 activos y 4 movimientos". */
export function cuantosTexto(filas: FilaImportada[]): string {
  const activos = filas.filter((f) => f.tenencia).length;
  const movimientos = filas.length - activos;
  const partes = [activos > 0 && `${activos} ${activos === 1 ? "activo" : "activos"}`, (movimientos > 0 || !activos) && `${movimientos} ${movimientos === 1 ? "movimiento" : "movimientos"}`];
  return partes.filter(Boolean).join(" y ");
}

export function Revision({
  resultado,
  nombreArchivo,
  marcadas,
  setMarcadas,
  deFotos,
  pregunta,
  children,
}: {
  resultado: Lista;
  nombreArchivo: string;
  marcadas: Set<string>;
  setMarcadas: (s: Set<string>) => void;
  deFotos: { avisos: string[]; desde: Desde | null; sinFecha: ReadonlySet<string> } | null;
  pregunta?: React.ReactNode;
  children: React.ReactNode;
}) {
  const principales = resultado.filas.filter((f) => !deLado(f));
  const afuera = resultado.filas.filter(deLado);
  // De una foto son pocas y es algo que tenés: se ven de entrada. Un archivo trae decenas de depósitos y retiros: plegadas.
  const [verAfuera, setVerAfuera] = useState(principales.length === 0 || deFotos !== null);
  const cuenta = (e: EstadoFila) => resultado.filas.filter((f) => f.estado === e).length;
  const listas = cuenta("lista") + cuenta("aviso");
  const alternar = (clave: string) => {
    const s = new Set(marcadas);
    if (s.has(clave)) s.delete(clave);
    else s.add(clave);
    setMarcadas(s);
  };
  const variosArchivos = new Set(resultado.filas.map((f) => f.archivo)).size > 1;
  // Se llega desde el botón de abajo de una pantalla larga: la revisión empieza por arriba.
  const inicio = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Con llaves: en Chrome nuevo scrollIntoView devuelve una promesa, y un efecto no puede devolver eso.
    void inicio.current?.scrollIntoView({ block: "start" });
  }, []);
  const lista = (filas: FilaImportada[]) => (
    <ul className="flex flex-col border-t border-border">
      {filas.map((f) => (
        <FilaVista key={claveFila(f)} fila={f} marcada={marcadas.has(claveFila(f))} alAlternar={() => alternar(claveFila(f))} conArchivo={variosArchivos} sinFecha={!!deFotos && !deFotos.desde && deFotos.sinFecha.has(claveFila(f))} />
      ))}
    </ul>
  );

  return (
    <div ref={inicio} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="text-bajada-chica" data-testid="resumen-revision">
          {listas > 0 ? `Encontramos ${cuantosTexto(resultado.filas.filter((f) => f.estado === "lista" || f.estado === "aviso"))} para sumar.` : "No encontramos nada nuevo para sumar."}
        </p>
        <p className="text-chico text-text-2">
          {deFotos ? (
            <>Fijate que las cantidades y lo que pagaste coincidan con {variosArchivos ? "tus fotos" : "tu foto"}.</>
          ) : (
            <>
              En <span className="font-medium break-all text-text">{nombreArchivo}</span>. Destildá lo que no quieras sumar.
            </>
          )}
          {deFotos && principales.length > 0 && afuera.length > 0 && ` ${afuera.length === 1 ? "1 queda" : `${afuera.length} quedan`} afuera: abajo te decimos por qué.`}
          {cuenta("aviso") > 0 && ` ${cuenta("aviso") === 1 ? "Hay 1 para mirar" : `Hay ${cuenta("aviso")} para mirar`} antes.`}
          {cuenta("error") > 0 && (deFotos ? " Lo que no se entiende no se suma: cargalo a mano." : " Lo que no se entiende no se suma: corregilo en el archivo y volvé a subirlo.")}
        </p>
      </div>
      {deFotos && deFotos.avisos.length > 0 && (
        <ul className="flex flex-col gap-1 border-l-2 border-border-strong pl-3 text-chico text-text-2" data-testid="avisos-fotos">
          {deFotos.avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      {resultado.reemplazos.length > 0 && (
        <p role="note" className="rounded-(--radius-card) bg-surface-2 px-4 py-3 text-chico text-text-2" data-testid="reemplazos">
          <span className="font-semibold text-text">Ahora vas a ver cada compra de {resultado.reemplazos.map((r) => r.ticker).join(", ")}.</span> En el archivo están todas, así que reemplazan a la que habíamos armado con el
          precio promedio (si destildás alguna, la dejamos como estaba).
        </p>
      )}
      {resultado.fechas.length > 0 && (
        <p role="note" className="rounded-(--radius-card) bg-surface-2 px-4 py-3 text-chico text-text-2" data-testid="fechas-corregidas">
          <span className="font-semibold text-text">Corregimos desde cuándo tenés {resultado.fechas.map((f) => `${f.ticker} (${fechaCorta(f.movimiento.fecha, true)})`).join(", ")}.</span> Es el día de tu
          primera compra, según los movimientos.
        </p>
      )}
      {pregunta}
      <div data-testid="filas-importadas" className="flex flex-col gap-2">
        {principales.length > 0 && lista(principales)}
        {afuera.length > 0 && (
          <div>
            <button type="button" aria-expanded={verAfuera} onClick={() => setVerAfuera(!verAfuera)} className="flex min-h-12 w-full items-center justify-between gap-4 text-left text-[15px] font-medium" data-testid="ver-afuera">
              {deFotos ? (afuera.length === 1 ? "1 no se suma" : `${afuera.length} no se suman`) : afuera.length === 1 ? "1 fila no se suma" : `${afuera.length} filas no se suman`}
              <span className="flex items-center gap-1.5 text-chico font-normal text-text-2">
                {verAfuera ? "Cerrar" : "Ver por qué"}
                <ChevronDown aria-hidden strokeWidth={1.75} className={cn("size-4 transition-transform duration-(--duration-base)", verAfuera && "rotate-180")} />
              </span>
            </button>
            {verAfuera && lista(afuera)}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

/** `sinFecha`: algo de una foto de lo que todavía no dijo desde cuándo lo tiene. */
function FilaVista({ fila, marcada, alAlternar, conArchivo, sinFecha }: { fila: FilaImportada; marcada: boolean; alAlternar: () => void; conArchivo: boolean; sinFecha: boolean }) {
  const marca = MARCA[fila.estado];
  const { activo } = fila;
  const moneda = activo?.moneda ?? "ARS";
  const conPrecio = activo && !esCuenta(activo.tipo) && fila.cantidad && fila.precio;
  // El total es lo que muestra la pantalla o el archivo del broker: así se compara de un vistazo.
  const total = fila.monto !== null ? Number(fila.monto) : conPrecio ? (Number(fila.cantidad) * Number(fila.precio)) / divisorPrecio(activo.tipo) : null;
  const puedeSumarse = seleccionable(fila);
  const donde = [`Fila ${fila.n}`, conArchivo && fila.archivo && `de ${fila.archivo}`].filter(Boolean).join(" ");
  const detalle = [
    fila.fecha && !sinFecha && `${fila.tenencia ? "Desde el " : ""}${fechaCorta(fila.fecha, true)}`,
    conPrecio && `${numero(Number(fila.cantidad), 6, 0)} a ${precioUnitario(Number(fila.precio), activo)}`,
    // Dónde buscarla en el archivo, solo si hay algo que mirar.
    fila.estado !== "lista" && !fila.tenencia && donde,
  ].filter(Boolean);

  return (
    <li className="border-b border-border">
      <label className={cn("flex items-start gap-3 py-3.5", puedeSumarse ? "cursor-pointer" : "opacity-80")}>
        <input type="checkbox" className={cn("mt-1.5 size-5 shrink-0 accent-(--c-inverse)", !puedeSumarse && "invisible")} checked={marcada} disabled={!puedeSumarse} onChange={alAlternar} aria-label={`Sumar la fila ${fila.n}`} />
        {activo && <LogoActivo activo={activo} />}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[15px] font-semibold">
              {!fila.tenencia && fila.tipo ? `${MOV[fila.tipo]} · ` : ""}
              {activo ? activo.nombre : (fila.texto ?? `Fila ${fila.n}`)}
              {activo?.ticker && activo.ticker !== activo.nombre && <span className="font-normal text-text-2"> {activo.ticker}</span>}
            </span>
            {total !== null && <span className="tabular shrink-0 text-[15px] font-medium">{dinero(total, moneda)}</span>}
          </span>
          {(detalle.length > 0 || marca.texto) && (
            <span className="tabular text-chico text-text-2">
              {detalle.join(" · ")}
              {marca.texto && (
                <span className={cn("font-medium", marca.clase)}>
                  {detalle.length > 0 && " · "}
                  {marca.texto}
                </span>
              )}
            </span>
          )}
          {fila.motivos.length > 0 && <span className={cn("text-chico", fila.estado === "error" ? "text-loss" : fila.estado === "aviso" ? "text-warn" : "text-text-2")}>{fila.motivos.join(" ")}</span>}
        </span>
      </label>
    </li>
  );
}
