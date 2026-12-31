import type { Activo, Movimiento, TipoActivo } from "@/lib/calculos/cartera";
import { d } from "@/lib/calculos/decimal";
import type { PreciosCartera } from "@/lib/data/servicios/cartera";
import { fechaCorta, numero } from "@/lib/format";
import { esCuenta, monedaDe } from "../activos";
import { fechaDe, interpretarPlanilla, numeroDe, type FilaImportada, type Importacion } from "../importar";
import { enCantidadesDeHoyAlImportar } from "../divisiones";
import type { DatosCartera } from "../repositorio";
import { balanzMovimientos, balanzTenencia, fechaDelNombre, formatoBalanz, leerNotaTenencia, primerasCompras, tenenciaImportadaHasta, tickersCompletos, type TenenciaActivo } from "./balanz";
import { aplicarMapeo, type Mapeo } from "./columnas";
import type { Omitida } from "./tipos";

/**
 * Importar uno o varios archivos a la vez: nuestra planilla, lo que exporta Balanz (que se reconoce por los títulos de
 * las columnas), el archivo de cualquier broker argentino con un `mapeo` de columnas que indica el usuario, o lo que se
 * leyó de unas capturas (la tenencia y los movimientos). Puro, como `interpretarPlanilla`: nada se guarda acá.
 */

type FormatoCaptura = "captura-tenencia" | "captura-movimientos";
export type Formato = "planilla" | "balanz-movimientos" | "balanz-tenencia" | "columnas" | FormatoCaptura;

export function detectarFormato(filas: string[][]): Formato {
  const balanz = formatoBalanz(filas);
  return balanz === "movimientos" ? "balanz-movimientos" : balanz === "tenencia" ? "balanz-tenencia" : "planilla";
}

/**
 * `mapeo`: las columnas que indicó el usuario, para un archivo que no es nuestra planilla ni de Balanz. `broker`: para la
 * nota. Lo demás es de las capturas, que ya vienen como filas de nuestra planilla: `formato`, el día de la tenencia
 * (`fecha`), el número de cada fila en la captura (`numeros`) y lo que no se suma (`omitidas`).
 */
export type ArchivoLeido = { nombre: string; filas: string[][]; mapeo?: Mapeo; broker?: string; formato?: FormatoCaptura; fecha?: string; numeros?: number[]; omitidas?: Omitida[] };

/**
 * ¿Hay que preguntar qué es cada columna? Sí, si no es de Balanz y no se reconoce como nuestra planilla (no encontramos
 * sus títulos, o faltan columnas).
 */
export function necesitaMapeo(filas: string[][]): boolean {
  return detectarFormato(filas) === "planilla" && !interpretarPlanilla(filas, { activos: [], movimientos: [] }, "2100-01-01", () => "x").ok;
}

/**
 * Una tenencia de Balanz ya guardada (una compra por activo, al precio promedio) que se cambia por cada compra y venta
 * del archivo de Movimientos. Al guardar se borran `movimientos` si quedaron tildadas todas las `filas` que la
 * reemplazan (si no, el activo se quedaría sin sus compras).
 */
export type Reemplazo = { ticker: string; movimientos: Movimiento[]; filas: { archivo: string; n: number }[] };

/** Una compra guardada que salió de una foto, con el día que dicen los movimientos. `antes`: el que había puesto la persona. */
export type FechaCorregida = { ticker: string; antes: string; movimiento: Movimiento };

export type ImportacionArchivos =
  | { ok: false; error: string }
  | { ok: true; filas: FilaImportada[]; activos: Activo[]; formatos: { nombre: string; formato: Formato }[]; reemplazos: Reemplazo[]; fechas: FechaCorregida[] };

const omitida = (o: Omitida, archivo: string): FilaImportada => ({
  n: o.n,
  estado: "omitida",
  motivos: [o.motivo],
  fecha: o.fecha,
  tipo: null,
  activo: null,
  movimiento: null,
  monto: null,
  cantidad: null,
  precio: null,
  texto: o.texto,
  archivo,
});

/** Movimientos en cantidades de hoy: sin esto, vender 40 YPF de las 100 que salieron de 10 parece vender de más. */
type AlDia = (movimientos: Movimiento[]) => Movimiento[];

/**
 * Una venta de más de lo que hay en la cartera (contando lo anterior y lo del archivo, en orden de fecha) se marca para
 * revisar: pasa cuando se suben solo los movimientos de un período y lo vendido se compró antes.
 */
function avisarVentasDeMas(filas: FilaImportada[], previos: Movimiento[], consejo: string, alDia: AlDia) {
  const tenencia = new Map<string, ReturnType<typeof d>>();
  const sumar = (id: string, q: ReturnType<typeof d>) => tenencia.set(id, (tenencia.get(id) ?? d(0)).plus(q));
  for (const m of alDia(previos)) {
    if (m.tipo === "compra") sumar(m.activoId, d(m.cantidad));
    else if (m.tipo === "venta") sumar(m.activoId, d(m.cantidad).neg());
  }
  const ordenadas = filas
    .filter((f) => f.movimiento && (f.estado === "lista" || f.estado === "aviso"))
    .sort((x, y) => x.fecha!.localeCompare(y.fecha!) || Number(x.tipo === "venta") - Number(y.tipo === "venta"));
  for (const f of ordenadas) {
    const m = alDia([f.movimiento!])[0]!;
    if (m.tipo === "compra") sumar(m.activoId, d(m.cantidad));
    if (m.tipo !== "venta") continue;
    sumar(m.activoId, d(m.cantidad).neg());
    if (tenencia.get(m.activoId)!.lt(0)) {
      f.estado = "aviso";
      f.motivos = [...f.motivos, `Vendés más ${f.activo?.ticker ?? f.texto} de lo que hay en tu cartera: si lo compraste antes de este archivo, ${consejo}`];
    }
  }
}

const COMPRA_O_VENTA = ["compra", "venta"];

/** Cuánto hay de cada ticker en unos movimientos: compras menos ventas. */
function cantidadPorTicker(movimientos: Movimiento[], activoDe: ReadonlyMap<string, Activo>) {
  const r = new Map<string, ReturnType<typeof d>>();
  for (const m of movimientos) {
    const ticker = activoDe.get(m.activoId)?.ticker?.toUpperCase();
    if (!ticker || !COMPRA_O_VENTA.includes(m.tipo)) continue;
    r.set(ticker, (r.get(ticker) ?? d(0)).plus(m.tipo === "compra" ? m.cantidad : d(m.cantidad).neg()));
  }
  return r;
}

/** Hasta cuándo está contado un activo que viene de una captura de tenencia, y desde cuándo lo contamos. */
type Contado = { hasta: string; desde: string };

/**
 * Un movimiento de un activo que ya está contado en una captura de tenencia no se suma de nuevo: queda sin tildar, y se
 * puede tildar si es de otro broker. `cruda` es la fila de la planilla (el lector puede no haberla entendido).
 */
function yaContada(fila: FilaImportada, cruda: string[], contados: ReadonlyMap<string, Contado>): FilaImportada {
  const c = contados.get((cruda[3] ?? "").toUpperCase());
  const fecha = fechaDe(cruda[0] ?? "");
  if (!c || !fecha || fila.estado === "repetida" || fila.estado === "omitida") return fila;
  const motivo = COMPRA_O_VENTA.includes(cruda[1] ?? "")
    ? fecha <= c.hasta && `Ya está contado en tu tenencia del ${fechaCorta(c.hasta, true)}. Tildalo solo si es de otro broker.`
    : fecha < c.desde && `Es de antes del ${fechaCorta(c.desde, true)}, el día desde el que contamos esta posición.`;
  if (!motivo) return fila;
  return { ...fila, estado: fila.movimiento ? "repetida" : "omitida", motivos: [motivo] };
}

/**
 * Interpreta los archivos en orden: primero las tenencias (su fecha marca qué movimientos ya están contados), después el
 * resto. Cada archivo ve los activos y movimientos que dejaron los anteriores, así lo repetido entre archivos también se
 * marca.
 *
 * Si con la tenencia de Balanz (la de los archivos o la ya guardada) viene el archivo de Movimientos y en él están todas
 * las compras y ventas de un activo (`tickersCompletos`), ese activo se carga con cada una en vez de una sola compra al
 * precio promedio: la de la tenencia nueva se omite y la guardada se reemplaza (`reemplazos`).
 *
 * Con una captura de tenencia es igual, con los movimientos de otras capturas o del archivo del broker. Si de un activo
 * falta alguna compra o venta (pasa cuando son muchas y no entran en las capturas), queda la posición y sus movimientos
 * de hasta ese día no se suman. Una posición de un activo que ya está en la cartera tampoco: se compara la cantidad.
 *
 * La foto tampoco dice cuándo se compró: vale lo que contestó la persona. Si los movimientos muestran la primera compra
 * (`primerasCompras`), vale ese día: en las posiciones de la foto nueva y en las ya guardadas (`fechas`).
 *
 * `precios` son los de la cartera: con ellos se sabe qué compras se dividieron después (ver `enCantidadesDeHoy`).
 */
export function interpretarArchivos(archivos: ArchivoLeido[], cartera: Pick<DatosCartera, "activos" | "movimientos">, hoy: string, nuevoId: () => string, precios: Pick<PreciosCartera, "divisiones" | "historicos"> | null = null): ImportacionArchivos {
  const alDia: AlDia = (movimientos) => enCantidadesDeHoyAlImportar(movimientos, precios);
  const conFormato = archivos.map((a) => ({ ...a, formato: a.formato ?? (a.mapeo ? ("columnas" as const) : detectarFormato(a.filas)) }));
  const esTenencia = (f: Formato) => f === "balanz-tenencia" || f === "captura-tenencia";
  const ordenados = [...conFormato].sort((a, b) => Number(esTenencia(b.formato)) - Number(esTenencia(a.formato)));
  let tenenciaHasta = tenenciaImportadaHasta(cartera.movimientos.map((m) => m.nota));

  // Las tenencias (guardadas y de los archivos) contra los boletos de los archivos de Movimientos.
  const activoDe = new Map(cartera.activos.map((a) => [a.id, a]));
  const guardadas = cartera.movimientos.flatMap((m): (TenenciaActivo & { movimiento: Movimiento; deCaptura: boolean })[] => {
    const nota = m.tipo === "compra" ? leerNotaTenencia(m.nota) : null;
    const activo = activoDe.get(m.activoId);
    return nota && activo?.ticker ? [{ ticker: activo.ticker.toUpperCase(), moneda: activo.moneda, cantidad: m.cantidad, fecha: nota.fecha, movimiento: m, deCaptura: nota.origen === "tu captura" }] : [];
  });
  const nuevas: TenenciaActivo[] = conFormato
    .filter((a) => a.formato === "balanz-tenencia")
    .flatMap((a) => {
      const fecha = fechaDelNombre(a.nombre) ?? hoy;
      return balanzTenencia(a.filas, fecha)
        .filas.slice(1)
        .map((f) => ({ ticker: f[3]!, moneda: f[5]!, cantidad: numeroDe(f[6]!) ?? "0", fecha }));
    });
  const boletos = conFormato.filter((a) => a.formato === "balanz-movimientos").flatMap((a) => balanzMovimientos(a.filas, null).filas.slice(1));
  const completosBalanz = tickersCompletos([...guardadas.filter((t) => !t.deCaptura), ...nuevas], boletos);

  // Lo mismo con las capturas de tenencia, contra los movimientos de cualquier broker. Un activo que ya está en la
  // cartera no se toma de la captura nueva: manda lo guardado.
  const enCartera = cantidadPorTicker(alDia(cartera.movimientos), activoDe);
  const hayEnCartera = (ticker: string) => enCartera.get(ticker)?.gt(0) ?? false;
  const deCapturas = new Map<string, TenenciaActivo & { desde: string }>();
  for (const a of conFormato) {
    if (a.formato !== "captura-tenencia") continue;
    for (const f of a.filas.slice(1)) {
      const ticker = f[3]!.toUpperCase();
      if (!ticker || hayEnCartera(ticker)) continue;
      // El mismo activo en dos brokers: se suma.
      const antes = deCapturas.get(ticker);
      const cantidad = d(numeroDe(f[6]!) ?? "0").plus(antes?.cantidad ?? 0).toString();
      deCapturas.set(ticker, { ticker, moneda: f[5]!, cantidad, fecha: a.fecha ?? hoy, desde: antes && antes.desde < f[0]! ? antes.desde : f[0]! });
    }
  }
  const movimientosDe = (a: (typeof conFormato)[number]) =>
    a.formato === "captura-movimientos"
      ? a.filas.slice(1)
      : a.formato === "columnas"
        ? aplicarMapeo(a.filas, a.mapeo!, a.broker ?? "Broker")
            .filas.slice(1)
            .map((f) => f.map((c, i) => (i === 5 && !c ? monedaDe(f[4] as TipoActivo) : c)))
        : [];
  const guardadasDeCaptura = guardadas.filter((t) => t.deCaptura);
  const deTodos = [...boletos, ...conFormato.flatMap(movimientosDe)];
  const completosCaptura = tickersCompletos([...guardadasDeCaptura, ...deCapturas.values()], deTodos);
  const primeras = primerasCompras([...guardadasDeCaptura, ...deCapturas.values()].filter((t) => !completosCaptura.has(t.ticker)), deTodos);
  /**
   * El día de la primera compra, si corresponde cambiarlo. No, si se cuenta desde el día de la foto: ese precio es el de
   * hoy, no el que pagó. Tampoco en dólares: si la foto estaba en pesos, se pasó con el MEP del día que dijo la persona.
   */
  const fechaReal = (ticker: string, moneda: string, desde: string, dia: string) => (moneda === "ARS" && desde < dia ? (primeras.get(ticker) ?? null) : null);
  const contados = new Map<string, Contado>();
  for (const t of [...guardadasDeCaptura.map((t) => ({ ...t, desde: t.movimiento.fecha })), ...deCapturas.values()]) {
    if (!completosCaptura.has(t.ticker)) contados.set(t.ticker, { hasta: t.fecha, desde: fechaReal(t.ticker, t.moneda, t.desde, t.fecha) ?? t.desde });
  }

  const completos = new Set([...completosBalanz, ...completosCaptura]);
  const reemplazadas = guardadas.filter((t) => (t.deCaptura ? completosCaptura : completosBalanz).has(t.ticker));
  const fechas = guardadasDeCaptura.flatMap((t): FechaCorregida[] => {
    const fecha = fechaReal(t.ticker, t.moneda, t.movimiento.fecha, t.fecha);
    return fecha && fecha !== t.movimiento.fecha ? [{ ticker: t.ticker, antes: t.movimiento.fecha, movimiento: { ...t.movimiento, fecha } }] : [];
  });
  const corregidas = new Map(fechas.map((f) => [f.movimiento.id, f.movimiento]));
  const sinReemplazadas = cartera.movimientos.filter((m) => !reemplazadas.some((t) => t.movimiento.id === m.id)).map((m) => corregidas.get(m.id) ?? m);

  const conMovimientos = new Set(sinReemplazadas.map((m) => m.activoId));
  const acumulado = { activos: [...cartera.activos], movimientos: sinReemplazadas };
  const filas: FilaImportada[] = [];
  const activos: Activo[] = [];

  for (const a of ordenados) {
    let r: Importacion;
    let omitidas: Omitida[] = [];
    let origen: number[] | null = null;
    // Las filas de la planilla que leyó `interpretarPlanilla` (la fila n es crudas[n − 1]), para mirar lo ya contado.
    let crudas = a.filas;
    if (a.formato === "planilla") {
      r = interpretarPlanilla(a.filas, acumulado, hoy, nuevoId);
    } else if (a.formato === "captura-tenencia" || a.formato === "captura-movimientos") {
      omitidas = a.omitidas ?? [];
      origen = a.numeros ?? null;
      if (a.formato === "captura-tenencia") crudas = a.filas.map((f, i) => (i ? [fechaReal(f[3]!.toUpperCase(), f[5]!, f[0]!, a.fecha ?? hoy) ?? f[0]!, ...f.slice(1)] : f));
      r = crudas.length > 1 ? interpretarPlanilla(crudas, acumulado, hoy, nuevoId) : { ok: true, filas: [], activos: [] };
    } else if (a.formato === "columnas") {
      const convertido = aplicarMapeo(a.filas, a.mapeo!, a.broker ?? "Broker");
      crudas = convertido.filas;
      omitidas = convertido.omitidas;
      origen = convertido.origen;
      r = convertido.filas.length > 1 ? interpretarPlanilla(convertido.filas, acumulado, hoy, nuevoId) : { ok: true, filas: [], activos: [] };
    } else {
      const fechaTenencia = a.formato === "balanz-tenencia" ? (fechaDelNombre(a.nombre) ?? hoy) : null;
      const convertido = fechaTenencia ? balanzTenencia(a.filas, fechaTenencia, completos) : balanzMovimientos(a.filas, tenenciaHasta, completos);
      crudas = convertido.filas;
      if (fechaTenencia && (!tenenciaHasta || fechaTenencia > tenenciaHasta)) tenenciaHasta = fechaTenencia;
      omitidas = convertido.omitidas;
      origen = convertido.origen;
      r = convertido.filas.length > 1 ? interpretarPlanilla(convertido.filas, acumulado, hoy, nuevoId) : { ok: true, filas: [], activos: [] };
    }
    if (!r.ok) return { ok: false, error: archivos.length > 1 ? `${a.nombre}: ${r.error}` : r.error };

    const propias = r.filas.map((f) => {
      const cruda = crudas[f.n - 1] ?? [];
      const fila: FilaImportada = { ...f, n: origen ? (origen[f.n - 2] ?? f.n) : f.n, archivo: a.nombre };
      if (a.formato === "captura-tenencia") {
        fila.tenencia = true;
        const ticker = (cruda[3] ?? "").toUpperCase();
        if (completosCaptura.has(ticker)) {
          return { ...fila, estado: "omitida" as const, movimiento: null, motivos: [`Usamos cada compra y venta de ${ticker}, con su fecha, en vez de una sola por lo que pagaste en total.`] };
        }
        // Ya está en la cartera: sin tildar, para no contarla dos veces. El motivo se completa al final, con todo sumado.
        if (fila.activo && (ticker ? hayEnCartera(ticker) : conMovimientos.has(fila.activo.id))) return { ...fila, estado: "repetida" as const, motivos: [] };
        if (cruda[0] !== a.filas[f.n - 1]?.[0]) fila.motivos = [...fila.motivos, "Es el día de tu primera compra, según los movimientos."];
        return fila;
      }
      if (a.formato !== "planilla" && a.formato !== "balanz-tenencia") return yaContada(fila, cruda, contados);
      // Una tenencia de un activo que ya tiene movimientos en la cartera los puede duplicar.
      if (a.formato === "balanz-tenencia" && fila.activo && conMovimientos.has(fila.activo.id) && (fila.estado === "lista" || fila.estado === "aviso")) {
        fila.estado = "aviso";
        fila.motivos = [...fila.motivos, `Ya tenés movimientos de ${fila.activo.ticker ?? fila.activo.nombre} en tu cartera: si son de Balanz, esta tenencia los duplica.`];
      }
      return fila;
    });
    if (a.formato === "balanz-movimientos") avisarVentasDeMas(propias, acumulado.movimientos, "subí también el Excel de Mis instrumentos.", alDia);
    if (a.formato === "columnas") avisarVentasDeMas(propias, acumulado.movimientos, "cargá primero lo que tenías (con la planilla).", alDia);
    if (a.formato === "captura-movimientos") avisarVentasDeMas(propias, acumulado.movimientos, "subí también la captura de tu tenencia.", alDia);
    filas.push(...[...propias, ...omitidas.map((o) => ({ ...omitida(o, a.nombre), ...(a.formato === "captura-tenencia" ? { tenencia: true } : {}) }))].sort((x, y) => x.n - y.n));
    activos.push(...r.activos);
    acumulado.activos.push(...r.activos);
    acumulado.movimientos.push(...propias.filter((f) => (f.estado === "lista" || f.estado === "aviso") && f.movimiento).map((f) => f.movimiento!));
  }

  if (!filas.length) return { ok: false, error: archivos.length > 1 ? "Los archivos no tienen movimientos." : "El archivo no tiene movimientos." };

  // Las posiciones que ya estaban en la cartera, contra lo que va a quedar con lo que se suma ahora.
  const quedan = cantidadPorTicker(alDia(acumulado.movimientos), new Map(acumulado.activos.map((x) => [x.id, x])));
  for (const f of filas) {
    if (!f.tenencia || f.estado !== "repetida" || f.motivos.length || !f.activo) continue;
    if (esCuenta(f.activo.tipo)) {
      f.motivos = [`Ya tenés ${f.activo.nombre} en tu cartera.`];
      continue;
    }
    const ticker = f.activo.ticker!;
    const tenes = quedan.get(ticker.toUpperCase()) ?? d(0);
    const enCaptura = d(f.movimiento ? alDia([f.movimiento])[0]!.cantidad : (f.cantidad ?? 0));
    // Al dividirse, la fracción se paga en plata: puede quedar menos de una de diferencia.
    const igual = tenes.eq(enCaptura) || (!tenes.isInteger() && tenes.minus(enCaptura).abs().lt(1));
    f.motivos = [
      igual
        ? "Ya está en tu cartera, con la misma cantidad."
        : `En tu cartera hay ${numero(tenes.toNumber(), 6, 0)} ${ticker} y en la captura, ${numero(enCaptura.toNumber(), 6, 0)}: subí la captura de los movimientos que faltan. Tildala solo si es de otro broker.`,
    ];
  }

  // Cada tenencia guardada que se reemplaza, con las filas nuevas de ese activo hasta el día de la tenencia.
  const deMovimientos = new Set(conFormato.filter((a) => a.formato === "balanz-movimientos" || a.formato === "columnas" || a.formato === "captura-movimientos").map((a) => a.nombre));
  const reemplazos: Reemplazo[] = [...new Set(reemplazadas.map((t) => t.ticker))]
    .map((ticker) => {
      const propias = reemplazadas.filter((t) => t.ticker === ticker);
      const hasta = propias.map((t) => t.fecha).sort().at(-1)!;
      const nuevasFilas = filas.filter(
        (f) => deMovimientos.has(f.archivo ?? "") && f.activo?.ticker?.toUpperCase() === ticker && (f.estado === "lista" || f.estado === "aviso") && (f.fecha ?? "") <= hasta,
      );
      return { ticker, movimientos: propias.map((t) => t.movimiento), filas: nuevasFilas.map((f) => ({ archivo: f.archivo ?? "", n: f.n })) };
    })
    .filter((r) => r.filas.length > 0);
  return { ok: true, filas, activos, formatos: conFormato.map((a) => ({ nombre: a.nombre, formato: a.formato })), reemplazos, fechas };
}
