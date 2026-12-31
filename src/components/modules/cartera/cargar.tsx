"use client";

import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { Activo, Movimiento } from "@/lib/calculos/cartera";
import { hoyAR } from "@/lib/calculos/fechas";
import { primeraCompraSubida } from "@/lib/cartera/brokers/balanz";
import { interpretarArchivos, necesitaMapeo, type ArchivoLeido, type ImportacionArchivos } from "@/lib/cartera/brokers";
import type { Mapeo } from "@/lib/cartera/brokers/columnas";
import { ajustarFotos } from "@/lib/cartera/fotos/lectura";
import { archivosDeFotos, vaEnDolares, type Desde, type FotoLeida } from "@/lib/cartera/fotos/tenencia";
import { filasDeExcel, leerCsv, type FilaImportada } from "@/lib/cartera/importar";
import { validarImportacion, type DatosCartera, type PortfolioRepository } from "@/lib/cartera/repositorio";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { abrirPro } from "@/lib/pro/cliente";
import { DesdeCuando } from "./desde-cuando";
import { FormMovimiento } from "./form-movimiento";
import { ImportarFotos } from "./importar-fotos";
import { guardarMapeo, MapeoColumnas, mapeoGuardado } from "./mapeo-columnas";
import { OpcionesDeCarga, type Via } from "./opciones-carga";
import { claveFila, cuantosTexto, deEntrada, Revision, seleccionable } from "./revision";
import { nombreBroker, SubirArchivo, type Broker } from "./subir-archivo";
import type { EstadoCartera } from "./use-cartera";

type Lista = Extract<ImportacionArchivos, { ok: true }>;

/** El MEP por fecha, sin esperar a que se valúe la cartera. Si falla, undefined: la fila dice que no se pudo pasar. */
const pedirMep = () =>
  fetch("/api/cartera/precios?ids=")
    .then((r) => (r.ok ? (r.json() as Promise<{ mep: [string, number][] }>) : null))
    .then((j) => j?.mep)
    .catch(() => undefined);

function irALaPregunta() {
  const pregunta = document.querySelector<HTMLElement>('[data-testid="desde-cuando"]');
  pregunta?.scrollIntoView({ block: "center" });
  pregunta?.querySelector("button")?.focus({ preventScroll: true });
}

/** Dónde está el panel: eligiendo cómo cargar, o ya en uno de los tres caminos. */
export type PasoCarga = "elegir" | Via;

/**
 * Cargar la cartera: un solo panel con tres caminos. Una foto de lo que tenés (Rinde Pro), el archivo de movimientos del
 * broker (o nuestra planilla, o el JSON que exporta la web, que reemplaza la cartera), o a mano. Con los dos primeros, antes
 * de guardar se ve qué se entendió de cada fila y se elige qué sumar: nada se guarda sin verlo.
 */
export function CargarCartera({
  paso,
  onPaso,
  activo,
  precios,
  datos,
  estado,
  conCuenta,
  repo,
  onGuardar,
  alTerminar,
}: {
  /** Null: cerrado. */
  paso: PasoCarga | null;
  onPaso: (paso: PasoCarga | null) => void;
  /** A mano, para sumar un movimiento de un activo que ya está. */
  activo?: Activo;
  precios: PreciosCartera | null;
  datos: DatosCartera | null;
  estado: EstadoCartera;
  conCuenta: boolean;
  repo: PortfolioRepository;
  onGuardar: (activo: Activo, movimiento: Movimiento) => Promise<void>;
  alTerminar: (mensaje: string, via: Via) => void;
}) {
  const mep = precios?.mep;
  const archivo = useRef<HTMLInputElement>(null);
  const [resultado, setResultado] = useState<Lista | null>(null);
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [broker, setBroker] = useState<Broker | null>(null);
  /** Archivos leídos que esperan que el usuario diga qué es cada columna (el de `indice`). */
  const [mapeando, setMapeando] = useState<{ leidos: ArchivoLeido[]; indice: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  /**
   * Si lo que se revisa salió de fotos: las leídas, lo que no se pudo leer, desde cuándo tiene las posiciones (null si no
   * lo dijo) y cuáles lo necesitan.
   */
  const [deFotos, setDeFotos] = useState<{ fotos: FotoLeida[]; avisos: string[]; desde: Desde | null; sinFecha: ReadonlySet<string>; mep?: [string, number][] } | null>(null);
  /** Volvió a la pantalla de subir para sumar otra captura a las ya leídas. */
  const [pidiendoMas, setPidiendoMas] = useState(false);

  const reiniciar = () => {
    setResultado(null);
    setMapeando(null);
    setMarcadas(new Set());
    setError(null);
    setDeFotos(null);
    setPidiendoMas(false);
    if (archivo.current) archivo.current.value = "";
  };

  const ir = (siguiente: PasoCarga | null) => {
    reiniciar();
    onPaso(siguiente);
  };

  const leerArchivos = async (lista: File[]) => {
    if (!lista.length) return;
    setError(null);
    setTrabajando(true);
    try {
      // El JSON que exporta la web reemplaza toda la cartera: va solo.
      const json = lista.find((f) => f.name.toLowerCase().endsWith(".json"));
      if (json) {
        if (lista.length > 1) return setError("El archivo .json reemplaza toda tu cartera: subilo solo, sin otros archivos.");
        const r = validarImportacion(JSON.parse(await json.text()));
        if (!r.ok) return setError(r.error);
        await repo.reemplazar(r.datos);
        ir(null);
        return alTerminar(`Cargamos ${r.datos.movimientos.length} movimientos`, "archivo");
      }
      const leidos: ArchivoLeido[] = [];
      for (const f of lista) {
        const nombre = f.name.toLowerCase();
        if (nombre.endsWith(".xlsx")) {
          const { readSheet } = await import("read-excel-file/universal");
          leidos.push({ nombre: f.name, filas: filasDeExcel(await readSheet(f)) });
        } else if (nombre.endsWith(".csv") || nombre.endsWith(".txt")) {
          leidos.push({ nombre: f.name, filas: leerCsv(await f.text()) });
        } else {
          return setError(nombre.endsWith(".xls") ? `${f.name} es un Excel viejo (.xls): abrilo y guardalo como .xlsx o .csv.` : `${f.name}: subí archivos .csv, .xlsx o .json.`);
        }
      }
      // Los archivos que no conocemos: con las columnas de la última vez, o se pregunta.
      const conMapeo = leidos.map((l) => {
        if (!necesitaMapeo(l.filas)) return l;
        const guardado = mapeoGuardado(l.filas);
        return guardado ? { ...l, mapeo: guardado, broker: nombreBroker(broker) } : l;
      });
      const falta = conMapeo.findIndex((l) => necesitaMapeo(l.filas) && !l.mapeo);
      if (falta >= 0) return setMapeando({ leidos: conMapeo, indice: falta });
      interpretar(conMapeo);
    } catch {
      setError("No pudimos leer el archivo. Fijate que sea un CSV o un Excel (.xlsx) y que no tenga contraseña.");
    } finally {
      setTrabajando(false);
      if (archivo.current) archivo.current.value = "";
    }
  };

  // La cartera de ejemplo no cuenta: ni para reusar activos ni para marcar repetidos.
  const leer = (leidos: ArchivoLeido[]) => interpretarArchivos(leidos, estado === "propia" && datos ? datos : { activos: [], movimientos: [] }, hoyAR(), () => crypto.randomUUID(), precios);

  const interpretar = (leidos: ArchivoLeido[]) => {
    const r = leer(leidos);
    if (!r.ok) return setError(r.error);
    setNombreArchivo(leidos.map((a) => a.nombre).join(", "));
    setResultado(r);
    setMarcadas(new Set(r.filas.filter(deEntrada).map(claveFila)));
  };

  /** Arma la vista previa de todas las capturas leídas. Mientras no diga desde cuándo tiene las posiciones, van sin fecha. */
  const interpretarFotos = (fotos: FotoLeida[], avisos: string[], desde: Desde | null, serie = mep) => {
    /** El último MEP hasta esa fecha (la serie es semanal), o null si no llega tan atrás. */
    const mepEn = (fecha: string) => {
      const dato = serie?.findLast(([f]) => f <= fecha);
      return dato ? { fecha: dato[0], valor: dato[1] } : null;
    };
    setError(null);
    const { archivos, dudas, sinFecha } = archivosDeFotos(fotos, hoyAR(), desde ?? { tipo: "fecha", fecha: hoyAR() }, mepEn);
    const leido = leer(archivos);
    if (!leido.ok) return setError(leido.error);
    const r = ajustarFotos(leido, dudas);
    // Lo que tildó o destildó se respeta; el resto queda como viene.
    const antes = new Map((resultado?.filas ?? []).map((f) => [claveFila(f), deEntrada(f)]));
    const tildada = (f: FilaImportada) => {
      const clave = claveFila(f);
      return seleccionable(f) && (antes.has(clave) && marcadas.has(clave) !== antes.get(clave) ? marcadas.has(clave) : deEntrada(f));
    };
    setMarcadas(new Set(r.filas.filter(tildada).map(claveFila)));
    setResultado(r);
    setDeFotos({ fotos, avisos, desde, sinFecha, mep: serie });
    setPidiendoMas(false);
  };

  /** Con la cartera recién abierta, los precios pueden no haber llegado: si hay algo en pesos para pasar a dólares, se esperan. */
  const alLeerFotos = async (fotos: FotoLeida[], avisos: string[], desde: Desde | null) => {
    const hayQuePasar = fotos.some((f) => f.lectura.posiciones.some(vaEnDolares));
    const serie = mep?.length || !hayQuePasar ? mep : await pedirMep();
    interpretarFotos(fotos, avisos, desde, serie);
  };

  /** Si ya subió los movimientos, lo de la foto arranca el día de su primera compra. Si no, se lo preguntamos. */
  const primera = estado === "propia" && datos ? primeraCompraSubida(datos.movimientos) : null;

  const verPro = () => {
    ir(null);
    abrirPro();
  };

  const alElegirColumnas = (mapeo: Mapeo) => {
    if (!mapeando) return;
    const { leidos, indice } = mapeando;
    guardarMapeo(leidos[indice]!.filas, mapeo);
    const siguientes = leidos.map((l, i) => (i === indice ? { ...l, mapeo, broker: nombreBroker(broker) } : l));
    const falta = siguientes.findIndex((l) => necesitaMapeo(l.filas) && !l.mapeo);
    if (falta >= 0) return setMapeando({ leidos: siguientes, indice: falta });
    setMapeando(null);
    setError(null);
    interpretar(siguientes);
  };

  const sumar = async () => {
    if (!resultado) return;
    const elegidas = resultado.filas.filter((f) => marcadas.has(claveFila(f)) && f.movimiento);
    const cuantas = cuantosTexto(elegidas);
    const usados = new Set(elegidas.map((f) => f.activo!.id));
    setTrabajando(true);
    try {
      if (estado === "demo") await repo.vaciar();
      await repo.sumar(
        resultado.activos.filter((a) => usados.has(a.id)),
        [...elegidas.map((f) => f.movimiento!), ...resultado.fechas.map((f) => f.movimiento)],
      );
      // La compra al precio promedio de una tenencia guardada se borra solo si quedaron tildadas todas las que la reemplazan.
      const reemplazados = resultado.reemplazos.filter((r) => r.filas.length > 0 && r.filas.every((f) => marcadas.has(`${f.archivo}#${f.n}`)));
      for (const m of reemplazados.flatMap((r) => r.movimientos)) await repo.borrarMovimiento(m.id);
      const via = deFotos ? "foto" : "archivo";
      ir(null);
      alTerminar(elegidas.length ? `Sumamos ${cuantas}` : "Fecha corregida", via);
    } catch {
      setError("No pudimos guardar. Probá de nuevo en un minuto.");
    } finally {
      setTrabajando(false);
    }
  };

  const input = (
    <input
      ref={archivo}
      type="file"
      multiple
      accept=".csv,.xlsx,.json,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      className="hidden"
      onChange={(e) => leerArchivos([...(e.target.files ?? [])])}
      data-testid="archivo-importar"
    />
  );
  const mensajeError = error && (
    <p role="alert" className="text-chico text-loss">
      {error}
    </p>
  );

  const elegidas = resultado?.filas.filter((f) => marcadas.has(claveFila(f))) ?? [];
  // Con posiciones y movimientos juntos, el botón dice cuántas filas: las dos cuentas no entran en un celular.
  const mezcla = elegidas.some((f) => f.tenencia) && elegidas.some((f) => !f.tenencia);
  // Se pregunta desde cuándo solo si hay alguna posición para sumar de la que se ve lo que pagó, pero no cuándo. Una vez
  // que contestó, la pregunta queda: puede cambiar la respuesta aunque con ella no se pueda sumar ninguna.
  const preguntar = deFotos !== null && resultado !== null && resultado.filas.some((f) => (seleccionable(f) || deFotos.desde !== null) && deFotos.sinFecha.has(claveFila(f)));
  const faltaDesde = deFotos !== null && !deFotos.desde && elegidas.some((f) => deFotos.sinFecha.has(claveFila(f)));

  const revisando = resultado !== null && !pidiendoMas;
  const TITULO: Record<PasoCarga, string> = { elegir: "Cargá tu cartera", foto: "Foto de lo que tenés", archivo: "Archivo de tus movimientos", mano: "Cargar a mano" };
  const titulo = pidiendoMas ? "Sumá otra foto" : revisando ? "Revisá antes de sumar" : mapeando ? "¿Qué es cada columna?" : TITULO[paso ?? "elegir"];
  // Volver a elegir el camino, mientras no haya nada leído que se pueda perder. Desde un activo se entra directo: no hay a dónde volver.
  const puedeVolver = paso !== null && paso !== "elegir" && !activo && !resultado && !mapeando;

  return (
    <Sheet abierto={paso !== null} onCambio={(v) => !v && ir(null)} titulo={titulo} descripcion={paso === "elegir" && estado === "demo" ? "Cuando guardes algo, se va la cartera de ejemplo." : undefined} ancho={580}>
      {input}
      {puedeVolver && (
        <button type="button" onClick={() => ir("elegir")} className="relative mb-5 inline-flex items-center gap-1.5 text-chico font-medium text-text-2 after:absolute after:-inset-x-2 after:-inset-y-3 hover:text-text" data-testid="volver-a-elegir">
          <ArrowLeft aria-hidden strokeWidth={1.75} className="size-4" />
          Otra forma de cargar
        </button>
      )}
      {paso === "elegir" || paso === null ? (
        <OpcionesDeCarga onElegir={ir} />
      ) : paso === "mano" ? (
        <FormMovimiento key={activo?.id ?? "nuevo"} inicial={activo} precios={precios} conCuenta={conCuenta} activosExistentes={estado === "propia" ? (datos?.activos ?? []) : []} onGuardar={onGuardar} />
      ) : pidiendoMas && deFotos ? (
        <div className="flex flex-col gap-5">
          <p className="text-chico text-text-2">
            {deFotos.fotos.length === 1 ? "Ya leímos una foto" : `Ya leímos ${deFotos.fotos.length} fotos`}. Lo que subas ahora se suma a eso.{" "}
            <button type="button" onClick={() => setPidiendoMas(false)} className="font-medium text-text underline underline-offset-2">
              Volver a revisar
            </button>
          </p>
          <ImportarFotos leidas={deFotos.fotos.length} alLeer={(nuevas, avisos) => alLeerFotos([...deFotos.fotos, ...nuevas], avisos, deFotos.desde)} alVerPro={verPro} />
        </div>
      ) : resultado ? (
        <Revision
          resultado={resultado}
          nombreArchivo={nombreArchivo}
          marcadas={marcadas}
          setMarcadas={setMarcadas}
          deFotos={deFotos}
          pregunta={preguntar && deFotos && <DesdeCuando valor={deFotos.desde} primera={primera} onCambio={(desde) => interpretarFotos(deFotos.fotos, deFotos.avisos, desde, deFotos.mep)} />}
        >
          {mensajeError}
          {/* Fijo abajo: con muchas filas, el botón queda siempre a la vista. */}
          <div className="sticky -bottom-6 -mb-6 flex items-center gap-3 border-t border-border bg-surface pt-4 pb-6">
            {/* Si falta la fecha, el botón lleva a la pregunta: con muchas posiciones queda lejos. */}
            <Button variante="primario" onClick={faltaDesde ? irALaPregunta : sumar} disabled={trabajando || (marcadas.size === 0 && !resultado.fechas.length)} data-testid="confirmar-importar">
              {trabajando ? "Guardando…" : faltaDesde ? "Decinos desde cuándo" : !elegidas.length && resultado.fechas.length ? "Corregir la fecha" : `Sumar ${mezcla ? `${elegidas.length} filas` : cuantosTexto(elegidas)}`}
            </Button>
            <Button variante="fantasma" onClick={() => (deFotos ? setPidiendoMas(true) : archivo.current?.click())} disabled={trabajando}>
              {deFotos ? "Otra foto" : "Otro archivo"}
            </Button>
          </div>
        </Revision>
      ) : mapeando ? (
        <MapeoColumnas key={mapeando.indice} archivo={mapeando.leidos[mapeando.indice]!} broker={nombreBroker(broker)} onListo={alElegirColumnas} onVolver={() => setMapeando(null)} />
      ) : paso === "foto" ? (
        <ImportarFotos alLeer={(fotos, avisos) => alLeerFotos(fotos, avisos, primera ? { tipo: "fecha", fecha: primera } : null)} alVerPro={verPro} alSubirArchivo={() => ir("archivo")} />
      ) : (
        <SubirArchivo trabajando={trabajando} error={mensajeError} broker={broker} onBroker={setBroker} alElegir={() => archivo.current?.click()} alSoltar={(archivos) => void leerArchivos(archivos)} />
      )}
    </Sheet>
  );
}
