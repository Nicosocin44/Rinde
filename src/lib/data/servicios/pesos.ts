import { pais } from "@/config/countries/ar";
import { LECAPS, PATRON_LECAP, tipoPorTicker } from "@data/ar/lecaps";
import caucionGuardada from "@data/historico/caucion/byma.json";
import { HISTORIAL_TASAS } from "@data/historico/tasas";
import type { FotoTasas } from "@data/historico/tasas/tipos";
import { fotoDeReferencia } from "@/lib/calculos/curvas";
import { resolverProveedor, type Proveedor } from "@data/ar/proveedores";
import {
  diasEntre,
  esHabil,
  fechaLiquidacion,
  habilesEntre,
  hoyAR,
  rendimientoLecap,
  sumarDias,
  teaCapitalizacionDiaria,
  teaDesdeTna,
  temDesdeTea,
  valorFinalImplicito,
} from "@/lib/calculos";
import * as ad from "../adapters/argentinadatos";
import * as byma from "../adapters/bymadata";
import * as d912 from "../adapters/data912";
import { conRespaldo } from "../cache";
import { cierreDeRueda, estadoPeriodico, mercadoAbierto, peorEstado, ruedaAnterior } from "../freshness";
import { FUENTES, type Caucion, type CurvaLecaps, type Excluido, type FondoMM, type Lecap, type OpcionPesos, type PlazoFijoBanco } from "../types";
import { ajusteCuadratico, ajusteNelsonSiegel, deduplicar, enBanda } from "../validacion";
import { cargarDiasNoHabiles } from "./feriados";
import type { z } from "zod";
import { bymaCaucionGuardadaSchema } from "../schemas";
import type { adCaucionesSchema, adCuentasSchema, adLetrasSchema, adPlazoFijoSchema, bymaCaucionesSchema, d912PanelSchema } from "../schemas";

const banda = pais.bandas.teaPesos;

function tasas(tna: number, dias: number | null) {
  const tea = dias === null ? teaCapitalizacionDiaria(tna) : teaDesdeTna(tna, dias);
  return { tna, tea: tea.toNumber(), tem: temDesdeTea(tea).toNumber() };
}

// ───────────────────────── Billeteras y cuentas remuneradas ─────────────────────────

/** Una condición real: no la cumple cualquiera (ser cliente de sueldo, consumir, que el banco te elija). */
const PATRON_CONDICION = /clientes|solo |plan sueldo|acumul|sumá|suma |personas jur|cartera (consumo|seleccionada)|operaciones/i;
/** Un tramo de saldo: "de $1 hasta $750.000". Por sí solo no es una condición. */
const PATRON_TRAMO = /\bde \$|\bdesde \$|hasta \$/i;

/** "BICA CUENTA POSITIVA 3" → "BICA CUENTA POSITIVA"; "UALA PLUS 2" → "UALA PLUS"; "NARANJA X FRASCOS 7-13" → "NARANJA X FRASCOS". */
function nombreBase(fondo: string): string {
  return fondo.replace(/\s+\d+(-\d+)?$/, "").trim();
}

function tituloCuenta(fondo: string, proveedor: Proveedor): string {
  const base = nombreBase(fondo).toLowerCase();
  if (base.includes("frascos")) return `${proveedor.nombre} · Frascos`;
  if (base.includes("plus")) return `${proveedor.nombre} Plus`;
  if (base.includes("cuenta positiva")) return `${proveedor.nombre} · Cuenta Positiva`;
  if (base.includes("hit iol")) return `${proveedor.nombre} · Hit IOL`;
  return proveedor.nombre;
}

export function normalizarCuentas(filas: z.infer<typeof adCuentasSchema>, hoy: string): { opciones: OpcionPesos[]; excluidas: Excluido[] } {
  const excluidas: Excluido[] = [];
  const candidatas: OpcionPesos[] = [];
  for (const f of filas) {
    const proveedor = resolverProveedor(f.fondo, "billetera");
    const nombre = tituloCuenta(f.fondo, proveedor);
    if (!(f.tna > 0)) {
      excluidas.push({ id: nombre, reason: "Sin tasa informada para este tramo" });
      continue;
    }
    const edad = diasEntre(f.fecha.slice(0, 10), hoy);
    if (edad > pais.frescura.tasaMaxDias) {
      excluidas.push({ id: nombre, reason: `Tasa sin actualizar desde el ${f.fecha.slice(0, 10)}` });
      continue;
    }
    const esFrasco = /frascos/i.test(f.fondo);
    const plazoFrasco = esFrasco ? Number(f.fondo.match(/(\d+)(?:-\d+)?$/)?.[1] ?? 7) : null;
    const t = tasas(f.tna, plazoFrasco);
    if (!enBanda(t.tea, banda)) {
      excluidas.push({ id: nombre, reason: "Tasa fuera del rango plausible" });
      continue;
    }
    const condicion = (f.condicionesCorto || f.condiciones || "").trim() || undefined;
    // Un mismo texto puede ser las dos cosas ("solo cartera seleccionada hasta $2.000.000"): la condición manda.
    const esTramo = PATRON_TRAMO.test(condicion ?? "");
    const condicionEspecial = PATRON_CONDICION.test(condicion ?? "");
    candidatas.push({
      id: `cuenta:${nombreBase(f.fondo).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      nombre,
      detalle: esFrasco ? `Plazo de 7 a 28 días` : esTramo ? condicion : undefined,
      proveedorId: proveedor.id,
      tipo: proveedor.tipo === "banco" ? "cuenta" : "billetera",
      ...t,
      plazoDias: plazoFrasco,
      liquidez: esFrasco ? "al_vencimiento" : "inmediata",
      tope: f.tope && f.tope > 0 ? f.tope : null,
      condicion: esTramo && !condicionEspecial ? undefined : condicion,
      condicionEspecial,
      garantia: proveedor.tipo === "banco" ? "SEDESA" : "Sin garantía",
      riesgo: proveedor.tipo === "banco" ? "muy bajo" : "bajo",
      asOf: f.fecha,
      fuenteId: "argentinadatos",
    });
  }
  // Tramos y frascos del mismo producto: queda uno solo (el de mejor tasa).
  const { unicas, excluidas: dup } = deduplicar(candidatas, (o) => o.id, (a, b) => a.tna > b.tna, (o) => `${o.nombre} (${o.detalle ?? "otro tramo"})`);
  return { opciones: unicas, excluidas: [...excluidas, ...dup] };
}

// ───────────────────────── FCI money market ─────────────────────────

/**
 * Administradoras (o marcas de fondos) conocidas → proveedor y app por la que se accede. El patrón se prueba con la
 * administradora y con el nombre del fondo: Investis administra Toronto Trust y Vinci Compass, cada uno con su marca.
 */
const FAMILIAS: { patron: RegExp; proveedorId: string; accesoPor?: string }[] = [
  { patron: /vinci compass/i, proveedorId: "vincicompass" },
  { patron: /toronto trust/i, proveedorId: "torontotrust" },
  { patron: /delta asset/i, proveedorId: "deltaam" },
  { patron: /mega ?qm/i, proveedorId: "megaqm" },
  { patron: /consultatio/i, proveedorId: "consultatio" },
  { patron: /mercado pago/i, proveedorId: "mercadopago", accesoPor: "Mercado Pago" },
  { patron: /ual[aá] fondos/i, proveedorId: "uala", accesoPor: "Ualá" },
  { patron: /cocos/i, proveedorId: "cocos", accesoPor: "Cocos" },
  { patron: /balanz/i, proveedorId: "balanz", accesoPor: "Balanz" },
  // Pellegrini es la gestora de fondos del Banco Nación: lleva su logo, como los fondos de Galicia, Santander o ICBC.
  { patron: /pellegrini/i, proveedorId: "bna" },
  { patron: /galicia/i, proveedorId: "galicia" },
  { patron: /santander/i, proveedorId: "santander" },
  { patron: /icbc/i, proveedorId: "icbc" },
  { patron: /supervielle/i, proveedorId: "supervielle" },
  { patron: /macro/i, proveedorId: "macro" },
  { patron: /allaria/i, proveedorId: "allaria" },
  { patron: /adcap/i, proveedorId: "adcap" },
  { patron: /sbs/i, proveedorId: "sbs" },
];

type FondoComparaTasas = {
  nombre: string;
  administradora: string;
  tipoRenta: string;
  moneda: string;
  fecha: string;
  patrimonio: number | null;
  plazoLiquidacionDias: number | null;
  rendimientos: { valorCuotaparte: number | null; ultimos7Dias: number | null; diasUltimos7Dias: number | null };
};

export function normalizarFondos(fondos: FondoComparaTasas[], hoy: string): { fondos: FondoMM[]; opciones: OpcionPesos[]; excluidas: Excluido[] } {
  const excluidas: Excluido[] = [];
  const validos: (FondoMM & { liquidacion: number; administradora: string })[] = [];
  for (const f of fondos) {
    if (f.tipoRenta !== "Mercado de Dinero" || !f.moneda.startsWith("Peso")) continue;
    const r = f.rendimientos;
    const [fondo = f.nombre, clase = ""] = f.nombre.split(/\s+-\s+/);
    if (!r.valorCuotaparte || !r.ultimos7Dias || !r.diasUltimos7Dias || !f.patrimonio) {
      excluidas.push({ id: f.nombre, reason: "Sin cuotaparte o sin patrimonio informado" });
      continue;
    }
    if (diasEntre(f.fecha, hoy) > pais.frescura.fciMaxDias) {
      excluidas.push({ id: f.nombre, reason: `Cuotaparte sin actualizar desde el ${f.fecha}` });
      continue;
    }
    // ComparaTasas informa la variación de la cuotaparte en %; la pasamos a TNA y TEA con nuestra fórmula.
    const directo = r.ultimos7Dias / 100;
    const dias = r.diasUltimos7Dias;
    const tna = (directo * 365) / dias;
    const tea = Math.pow(1 + directo, 365 / dias) - 1;
    if (!enBanda(tea, banda)) {
      excluidas.push({ id: f.nombre, reason: "Rendimiento fuera del rango plausible" });
      continue;
    }
    const familia = FAMILIAS.find((x) => x.patron.test(f.administradora) || x.patron.test(fondo));
    const proveedorId = familia?.proveedorId ?? resolverProveedor(fondo.split(" ")[0] ?? fondo, "fondo").id;
    validos.push({
      id: `fci:${fondo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      fondo,
      clase: clase.replace(/^Clase\s+/i, ""),
      proveedorId,
      accesoPor: familia?.accesoPor,
      tna,
      tea,
      vcp: r.valorCuotaparte,
      fechaVcp: f.fecha,
      fechaVcpAnterior: new Date(Date.parse(f.fecha) - dias * 86_400_000).toISOString().slice(0, 10),
      dias,
      patrimonio: f.patrimonio,
      liquidacion: f.plazoLiquidacionDias ?? 0,
      administradora: f.administradora,
    });
  }
  // Una clase por fondo: la de acceso minorista (Clase A); si no hay, la de mayor patrimonio.
  const { unicas, excluidas: dup } = deduplicar(
    validos,
    (f) => f.id,
    (a, b) => (a.clase === "A") !== (b.clase === "A") ? a.clase === "A" : a.patrimonio > b.patrimonio,
    (f) => `${f.fondo} - Clase ${f.clase}`,
  );
  const opciones: OpcionPesos[] = unicas.map((f) => ({
    id: f.id,
    nombre: f.accesoPor && !f.fondo.toLowerCase().includes(f.accesoPor.toLowerCase()) ? `${f.fondo} (${f.accesoPor})` : f.fondo,
    detalle: `Fondo money market · Clase ${f.clase}`,
    proveedorId: f.proveedorId,
    tipo: "fci",
    tna: f.tna,
    tea: f.tea,
    tem: temDesdeTea(f.tea).toNumber(),
    plazoDias: null,
    liquidez: f.liquidacion === 0 ? "inmediata" : "24hs",
    tope: null,
    condicionEspecial: false,
    garantia: "Cartera del fondo",
    riesgo: "bajo",
    asOf: f.fechaVcp,
    fuenteId: "cnv",
  }));
  return { fondos: unicas.sort((a, b) => b.tea - a.tea), opciones, excluidas: [...excluidas, ...dup] };
}

// ───────────────────────── Plazo fijo ─────────────────────────

const PLAZOS_PF = [30, 60, 90, 180, 365] as const;

export function normalizarPlazosFijos(filas: z.infer<typeof adPlazoFijoSchema>, asOf = new Date().toISOString()): { bancos: PlazoFijoBanco[]; opciones: OpcionPesos[]; excluidas: Excluido[] } {
  const excluidas: Excluido[] = [];
  const bancos: PlazoFijoBanco[] = [];
  const opciones: OpcionPesos[] = [];
  const vistos = new Set<string>();
  for (const f of filas) {
    const proveedor = resolverProveedor(f.entidad, "banco");
    if (vistos.has(proveedor.id)) {
      excluidas.push({ id: proveedor.nombre, reason: "Duplicado" });
      continue;
    }
    vistos.add(proveedor.id);
    const tnaClientes = f.tnaClientes && f.tnaClientes > 0 ? f.tnaClientes : null;
    const tnaNoClientes = f.tnaNoClientes && f.tnaNoClientes > 0 ? f.tnaNoClientes : null;
    const porPlazo: PlazoFijoBanco["porPlazo"] = {};
    if (tnaClientes) porPlazo[30] = tnaClientes;
    for (const t of f.tasas ?? []) {
      if (!t.tna || t.tna <= 0 || t.plazoMinDias === null || t.plazoMinDias !== t.plazoMaxDias) continue;
      const plazo = PLAZOS_PF.find((p) => p === t.plazoMinDias);
      if (plazo && porPlazo[plazo] === undefined) porPlazo[plazo] = t.tna;
    }
    if (Object.keys(porPlazo).length === 0) {
      excluidas.push({ id: proveedor.nombre, reason: "Sin tasa informada" });
      continue;
    }
    bancos.push({ id: proveedor.id, banco: proveedor.nombre, proveedorId: proveedor.id, tnaClientes, tnaNoClientes, porPlazo, enlace: f.enlace ?? null });
    for (const [plazoTexto, tna] of Object.entries(porPlazo)) {
      const dias = Number(plazoTexto);
      const t = tasas(tna, dias);
      if (!enBanda(t.tea, banda)) {
        excluidas.push({ id: `${proveedor.nombre} ${dias} días`, reason: "Tasa fuera del rango plausible" });
        continue;
      }
      opciones.push({
        id: `pf:${proveedor.id}:${dias}`,
        nombre: proveedor.nombre,
        detalle: `Plazo fijo a ${dias} días`,
        proveedorId: proveedor.id,
        tipo: "plazo_fijo",
        ...t,
        plazoDias: dias,
        liquidez: "al_vencimiento",
        tope: null,
        condicion: dias === 30 && !tnaNoClientes ? "Tasa para clientes del banco" : undefined,
        condicionEspecial: false,
        garantia: "SEDESA",
        riesgo: "muy bajo",
        asOf,
        fuenteId: "argentinadatos",
      });
    }
  }
  return { bancos: bancos.sort((a, b) => (b.porPlazo[30] ?? 0) - (a.porPlazo[30] ?? 0)), opciones, excluidas };
}

// ───────────────────────── Caución ─────────────────────────

/** Las cauciones de una fuente: una por plazo, ordenadas, con la fecha de la rueda de la que salen. */
export type CaucionesDeFuente = { cauciones: Caucion[]; ultimaRueda: string | null };
export type FuenteCaucion = "byma" | "argentinadatos";

function ordenar(cauciones: Caucion[]): CaucionesDeFuente {
  const lista = cauciones.filter((c) => c.plazoDias > 0 && enBanda(c.tea, banda)).sort((a, b) => a.plazoDias - b.plazoDias);
  return { cauciones: lista, ultimaRueda: lista.map((c) => c.fecha).sort().at(-1) ?? null };
}

/** ArgentinaDatos: la tasa viene en porcentaje, con la fecha de la rueda. */
export function normalizarCauciones(filas: z.infer<typeof adCaucionesSchema>): CaucionesDeFuente {
  return ordenar(
    filas
      .filter((f) => f.tasaActual && f.tasaActual > 0)
      .map((f) => {
        const tna = (f.tasaActual ?? 0) / 100;
        return { plazoDias: f.plazo, tna, tea: tasas(tna, f.plazo).tea, monto: f.montoContado ?? 0, fecha: f.fechaOperacion };
      }),
  );
}

/** BYMA mezcla escalas según el campo (0,215 o 21,5): una TNA de más de 300 % no existe, así que un valor mayor a 3 es un porcentaje. */
const comoFraccion = (v: number) => (v > 3 ? v / 100 : v);

/** El último día hábil hasta `fecha`, incluida. */
function habilHasta(fecha: string, feriados: ReadonlySet<string>): string {
  let f = fecha;
  while (!esHabil(f, feriados)) f = sumarDias(f, -1);
  return f;
}

/**
 * BYMA Data: solo las cauciones en pesos. La fila no trae la fecha: BYMA cuenta los días al vencimiento desde la rueda,
 * así que la rueda es el vencimiento menos esos días (si cae en un día no hábil, vale el hábil anterior). El plazo se
 * cuenta siempre desde la rueda.
 *
 * - Con operaciones en la rueda: la tasa promedio del día, ponderada por monto (si falta, la última), y el monto operado.
 * - Sin ninguna operación todavía (antes de que abra el mercado): el cierre de la rueda anterior al día desde el que
 *   cuenta BYMA, sin monto. Si cuenta desde un sábado, ese cierre es el del viernes.
 */
export function normalizarCaucionesByma(filas: z.infer<typeof bymaCaucionesSchema>, feriados: ReadonlySet<string>): CaucionesDeFuente {
  const pesos = filas.filter((f) => f.underlyingSymbol === "PESOS" && /^\d{4}-\d{2}-\d{2}/.test(f.maturityDate));
  if (pesos.length === 0) return { cauciones: [], ultimaRueda: null };
  const vencimiento = (f: (typeof pesos)[number]) => f.maturityDate.slice(0, 10);
  const base = pesos.map((f) => sumarDias(vencimiento(f), -f.daysToMaturity)).sort().at(-1)!;
  const rueda = habilHasta(base, feriados);
  const caucion = (vto: string, tna: number, monto: number | null, fecha: string): Caucion => {
    const plazo = diasEntre(fecha, vto);
    return { plazoDias: plazo, tna, tea: tasas(tna, plazo).tea, monto, fecha };
  };

  const operadas = pesos.filter((f) => (f.volumeAmount ?? 0) > 0 && ((f.vwap ?? 0) > 0 || (f.trade ?? 0) > 0));
  if (operadas.length > 0) {
    return ordenar(operadas.map((f) => caucion(vencimiento(f), comoFraccion((f.vwap ?? 0) > 0 ? f.vwap! : f.trade!), f.volumeAmount!, rueda)));
  }
  const anterior = habilHasta(sumarDias(base, -1), feriados);
  return ordenar(pesos.filter((f) => (f.previousSettlementPrice ?? 0) > 0).map((f) => caucion(vencimiento(f), comoFraccion(f.previousSettlementPrice!), null, anterior)));
}

/**
 * La última rueda de BYMA que guarda el job diario (scripts/guardar-caucion.mjs). Los fines de semana y feriados BYMA
 * contesta una lista vacía: sin esto, quedaba ArgentinaDatos, atrasado, y la caución salía del comparador. Se lee igual
 * que la respuesta en vivo; si el archivo está vacío o no tiene la forma esperada, no cuenta.
 */
export function caucionesGuardadas(archivo: unknown, feriados: ReadonlySet<string>): CaucionesDeFuente | null {
  const r = bymaCaucionGuardadaSchema.safeParse(archivo);
  if (!r.success) return null;
  const datos = normalizarCaucionesByma(r.data.filas, feriados);
  return datos.cauciones.length > 0 ? datos : null;
}

/**
 * De las fuentes que respondieron, la de la rueda más reciente (a igual rueda, la primera de la lista: BYMA). Vigente si
 * esa rueda tiene, como mucho, `caucionMaxHabiles` días hábiles de atraso.
 *
 * Una rueda posterior a hoy no cuenta: de noche ArgentinaDatos anota las operaciones con la fecha en que se liquidan
 * (el viernes a la noche, la del lunes), con montos mínimos. Le ganaba a la rueda completa de BYMA y el sitio mostraba
 * "Cierre del 21 dic" el 18.
 */
export function elegirCauciones(
  candidatas: { fuente: FuenteCaucion; datos: CaucionesDeFuente | null }[],
  hoy: string,
  feriados: ReadonlySet<string>,
): (CaucionesDeFuente & { fuente: FuenteCaucion; vigente: boolean }) | null {
  let mejor: { fuente: FuenteCaucion; datos: CaucionesDeFuente } | null = null;
  for (const c of candidatas) {
    if (!c.datos?.ultimaRueda || c.datos.cauciones.length === 0 || c.datos.ultimaRueda > hoy) continue;
    if (!mejor || c.datos.ultimaRueda > mejor.datos.ultimaRueda!) mejor = { fuente: c.fuente, datos: c.datos };
  }
  if (!mejor) return null;
  const vigente = habilesEntre(mejor.datos.ultimaRueda!, hoy, feriados) <= pais.frescura.caucionMaxHabiles;
  return { ...mejor.datos, fuente: mejor.fuente, vigente };
}

function opcionesCaucion(cauciones: Caucion[], fuente: FuenteCaucion): OpcionPesos[] {
  // Una opción por plazo representativo: la más cercana a 7 y a 30 días.
  const elegir = (objetivo: number) => cauciones.reduce<Caucion | null>((m, c) => (!m || Math.abs(c.plazoDias - objetivo) < Math.abs(m.plazoDias - objetivo) ? c : m), null);
  const elegidas = [...new Set([elegir(7), elegir(30)].filter((c): c is Caucion => c !== null))];
  return elegidas.map((c) => ({
    id: `caucion:${c.plazoDias}`,
    nombre: `Caución a ${c.plazoDias} ${c.plazoDias === 1 ? "día" : "días"}`,
    detalle: "Colocadora, en un broker",
    proveedorId: "byma",
    tipo: "caucion",
    tna: c.tna,
    tea: c.tea,
    tem: temDesdeTea(c.tea).toNumber(),
    plazoDias: c.plazoDias,
    liquidez: "al_vencimiento",
    tope: null,
    condicion: "Necesitás cuenta en un broker",
    condicionEspecial: false,
    garantia: "Garantía de mercado",
    riesgo: "muy bajo",
    asOf: c.fecha,
    fuenteId: fuente,
  }));
}

// ───────────────────────── LECAPs y BONCAPs ─────────────────────────

type Panel = z.infer<typeof d912PanelSchema>;

/**
 * Arma la curva de letras capitalizables con validación de sanidad:
 *  - vencidas (días ≤ 0) → excluidas;
 *  - ≤ 5 días hábiles al vencimiento → en la tabla con "Vence en X días", fuera de la curva;
 *  - sin operaciones hoy → fuera de la curva;
 *  - TEA fuera de banda → excluida;
 *  - a más de 3 desvíos del ajuste → "Atípica", fuera del ajuste.
 */
export function normalizarLecaps(
  precios: Panel,
  letrasAd: z.infer<typeof adLetrasSchema> | null,
  hoy: string,
  feriados: ReadonlySet<string>,
): { curva: CurvaLecaps; excluidas: Excluido[] } {
  const excluidas: Excluido[] = [];
  const liquidacion = fechaLiquidacion(hoy, "24hs", feriados);
  const estatica = new Map(LECAPS.map((l) => [l.ticker, l]));
  const deAd = new Map((letrasAd?.letras ?? []).map((l) => [l.ticker, l]));
  const vistas = new Set<string>();
  const letras: Lecap[] = [];

  for (const p of precios) {
    if (!PATRON_LECAP.test(p.symbol) || vistas.has(p.symbol)) continue;
    vistas.add(p.symbol);
    const conocida = estatica.get(p.symbol);
    const ad = deAd.get(p.symbol);
    const vencimiento = conocida?.vencimiento ?? ad?.fechaVencimiento;
    if (!vencimiento) {
      excluidas.push({ id: p.symbol, reason: "Sin fecha de vencimiento conocida" });
      continue;
    }
    const dias = diasEntre(liquidacion, vencimiento);
    if (dias <= 0) {
      excluidas.push({ id: p.symbol, reason: "Vencida" });
      continue;
    }
    const precio = p.c && p.c > 0 ? p.c : p.px_bid && p.px_ask ? (p.px_bid + p.px_ask) / 2 : null;
    if (!precio) {
      excluidas.push({ id: p.symbol, reason: "Sin precio" });
      continue;
    }
    // Valor final: de la tabla; si es una letra nueva, implícito en el precio y la TEA que publica ArgentinaDatos.
    let vf = conocida?.vf ?? null;
    let vfEstimado = conocida?.vfEstimado ?? true;
    if (vf === null && ad?.precioArs && ad.teaPorcentaje !== null && ad.diasAlVencimiento) {
      vf = valorFinalImplicito(ad.precioArs, ad.teaPorcentaje / 100, ad.diasAlVencimiento).toNumber();
      vfEstimado = true;
    }
    if (vf === null) {
      excluidas.push({ id: p.symbol, reason: "Sin valor final conocido" });
      continue;
    }
    const r = rendimientoLecap(vf, precio, dias);
    if (!r || !enBanda(r.tea.toNumber(), banda)) {
      excluidas.push({ id: p.symbol, reason: "Tasa fuera del rango plausible" });
      continue;
    }
    const habiles = habilesEntre(hoy, vencimiento, feriados);
    const sinOperar = !p.v || p.v <= 0;
    const porVencer = habiles <= pais.lecaps.minHabilesCurva;
    letras.push({
      ticker: p.symbol,
      tipo: conocida?.tipo ?? tipoPorTicker(p.symbol),
      vencimiento,
      dias,
      precio,
      vf,
      vfEstimado,
      directo: r.directo.toNumber(),
      tna: r.tna.toNumber(),
      tea: r.tea.toNumber(),
      tem: r.tem.toNumber(),
      variacion: p.pct_change !== null ? p.pct_change / 100 : null,
      volumen: p.v ?? 0,
      enCurva: !sinOperar && !porVencer,
      etiqueta: porVencer ? `Vence en ${habiles} ${habiles === 1 ? "día hábil" : "días hábiles"}` : sinOperar ? "Sin operaciones hoy" : undefined,
    });
  }

  const enCurva = letras.filter((l) => l.enCurva);
  for (const l of atipicas(enCurva)) {
    l.enCurva = false;
    l.etiqueta = "Atípica: se aleja de la curva";
  }
  const ajuste = curvaAjustada(letras.filter((l) => l.enCurva));
  return { curva: { letras: letras.sort((a, b) => a.dias - b.dias), ajuste, liquidacion }, excluidas };
}

type PuntoLetra = { dias: number; tea: number };

/** Curva ajustada con Nelson-Siegel (t en años). Con menos de 4 puntos, cuadrática sobre ln(días) como respaldo. */
function ajustarLetras(ls: PuntoLetra[]) {
  const ns = ajusteNelsonSiegel(ls.map((l) => ({ x: l.dias / 365, y: l.tea })));
  if (ns) return { f: (dias: number) => ns.f(dias / 365), desvio: ns.desvio };
  const q = ajusteCuadratico(ls.map((l) => ({ x: Math.log(l.dias), y: l.tea })));
  return q ? { f: (dias: number) => q.f(Math.log(dias)), desvio: q.desvio } : null;
}

/**
 * Letras que se alejan de la curva más de `desviosAtipico` desvíos (con un piso de 0,4 puntos por desvío).
 * Cada letra del medio se compara con la curva armada SIN ella: si no, Nelson-Siegel se dobla para pasar cerca del
 * punto raro y el desvío no lo delata (el 18/12/2026, S16F7 a 21,6 % entre letras de 27 % y 28 % dibujaba una U).
 * Las de las puntas se comparan con la curva completa: sin ellas, la curva tendría que extrapolar.
 */
export function atipicas<T extends PuntoLetra>(ls: T[]): T[] {
  if (ls.length < 6) return [];
  const k = pais.lecaps.desviosAtipico;
  const orden = [...ls].sort((a, b) => a.dias - b.dias);
  const completa = ajustarLetras(orden);
  return orden.filter((l, i) => {
    const punta = i === 0 || i === orden.length - 1;
    const a = punta ? completa : ajustarLetras(orden.filter((o) => o !== l));
    return a !== null && Math.abs(l.tea - a.f(l.dias)) > k * Math.max(a.desvio, 0.004);
  });
}

/** 49 puntos de la curva ajustada entre la letra más corta y la más larga (vacío con menos de 3 letras). */
export function curvaAjustada(ls: PuntoLetra[]): CurvaLecaps["ajuste"] {
  const ajuste = ls.length >= 3 ? ajustarLetras(ls) : null;
  if (!ajuste) return [];
  const min = Math.min(...ls.map((l) => l.dias));
  const max = Math.max(...ls.map((l) => l.dias));
  const puntos: CurvaLecaps["ajuste"] = [];
  for (let i = 0; i <= 48; i++) {
    const dias = min + ((max - min) * i) / 48;
    const tea = ajuste.f(dias);
    if (Number.isFinite(tea)) puntos.push({ dias, tea });
  }
  return puntos;
}

/**
 * Las letras de hoy con su TEA de una foto guardada (hace una semana): se recalcula con el precio de ese día, el valor
 * final de hoy y los días desde la liquidación de ese día, igual que la de hoy. Las que hoy están fuera de la curva
 * tampoco entran. Sirve para el cambio semanal de cada tramo.
 */
export function curvaDeLaFoto(
  letras: Pick<Lecap, "ticker" | "vencimiento" | "vf" | "enCurva">[],
  foto: FotoTasas,
  liquidacion: string,
): { id: string; dias: number; tea: number }[] {
  return letras.flatMap((l) => {
    const antes = foto.letras[l.ticker];
    if (!l.enCurva || !antes || antes.precio <= 0) return [];
    const dias = diasEntre(liquidacion, l.vencimiento);
    const r = dias > 0 ? rendimientoLecap(l.vf, antes.precio, dias) : null;
    return r && enBanda(r.tea.toNumber(), banda) ? [{ id: l.ticker, dias, tea: r.tea.toNumber() }] : [];
  });
}

/** Las letras de hace una semana (la última foto guardada con 7 días o más), para el cambio semanal de cada tramo. */
export async function curvaLecapsAnterior(curva: CurvaLecaps, hoy = hoyAR()): Promise<{ fecha: string; puntos: { id: string; dias: number; tea: number }[] } | null> {
  const fecha = fotoDeReferencia(Object.keys(HISTORIAL_TASAS), hoy);
  if (!fecha) return null;
  const { sinLiquidacion } = await cargarDiasNoHabiles();
  const puntos = curvaDeLaFoto(curva.letras, HISTORIAL_TASAS[fecha]!, fechaLiquidacion(fecha, "24hs", sinLiquidacion));
  return puntos.length > 0 ? { fecha, puntos } : null;
}

function opcionesLecap(curva: CurvaLecaps, asOf: string): OpcionPesos[] {
  return curva.letras
    .filter((l) => l.enCurva)
    .map((l) => ({
      id: `lecap:${l.ticker}`,
      nombre: `${l.tipo === "LECAP" ? "LECAP" : "BONCAP"} ${l.ticker}`,
      detalle: `Vence el ${l.vencimiento.split("-").reverse().join("/")}`,
      proveedorId: "tesoro",
      tipo: "lecap",
      tna: l.tna,
      tea: l.tea,
      tem: l.tem,
      plazoDias: l.dias,
      liquidez: "mercado",
      tope: null,
      condicion: "Necesitás cuenta en un broker. Si la vendés antes, cobrás el precio de ese día.",
      condicionEspecial: false,
      garantia: "Tesoro nacional",
      riesgo: "bajo",
      asOf,
      fuenteId: "data912",
    }));
}

// ───────────────────────── Carga ─────────────────────────

export type DatosPesos = {
  opciones: OpcionPesos[];
  plazosFijos: PlazoFijoBanco[];
  fondos: FondoMM[];
  cauciones: { lista: Caucion[]; vigente: boolean; ultimaRueda: string | null; fuente: FuenteCaucion | null };
  curva: CurvaLecaps;
  /** Estado por bloque, para mostrar la frescura de cada tabla. */
  estados: Record<"cuentas" | "fondos" | "plazosFijos" | "cauciones" | "lecaps", { ok: boolean; asOf: string | null }>;
};

export async function cargarPesos() {
  return conRespaldo<DatosPesos>("pesos", [FUENTES.argentinadatos, FUENTES.cnv, FUENTES.data912, FUENTES.byma], async () => {
    const ahora = new Date();
    const hoy = hoyAR(ahora);
    // Todo lo de pesos cuenta por liquidación: los días en que no se liquida, BYMA no informa cauciones aunque haya rueda.
    const { sinLiquidacion: feriados, sinRueda } = await cargarDiasNoHabiles();
    // Un feriado, un fin de semana o antes de que abra, lo que traen las fuentes es de la última rueda, no de hoy.
    const rueda = ruedaAnterior(true, ahora, sinRueda);
    const alDia = rueda ? cierreDeRueda(rueda) : ahora.toISOString();
    const [cuentasR, fondosR, pfR, caucionesR, caucionesBymaR, notasR, bonosR, letrasR] = await Promise.allSettled([
      ad.cuentasRemuneradas(),
      cargarComparaTasas(),
      ad.plazosFijos(),
      ad.caucionesArs(),
      byma.cauciones(),
      d912.panel("arg_notes"),
      d912.panel("arg_bonds"),
      ad.letras(),
    ]);
    const excluidas: Excluido[] = [];
    const ok = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);

    const cuentas = ok(cuentasR) ? normalizarCuentas(ok(cuentasR)!, hoy) : null;
    const fondos = ok(fondosR) ? normalizarFondos(ok(fondosR)!, hoy) : null;
    const pf = ok(pfR) ? normalizarPlazosFijos(ok(pfR)!, alDia) : null;
    // Caución: BYMA Data (la fuente original, con la rueda del día); si no trae nada (fin de semana o feriado), la última
    // rueda de BYMA que guardamos; y ArgentinaDatos de respaldo. Vale la rueda más reciente; a igual rueda, la de BYMA en vivo.
    const cau = elegirCauciones(
      [
        { fuente: "byma", datos: ok(caucionesBymaR) ? normalizarCaucionesByma(ok(caucionesBymaR)!, feriados) : null },
        { fuente: "byma", datos: caucionesGuardadas(caucionGuardada, feriados) },
        { fuente: "argentinadatos", datos: ok(caucionesR) ? normalizarCauciones(ok(caucionesR)!) : null },
      ],
      hoy,
      feriados,
    );

    // Precios de letras: data912 (en vivo). Si falla, el precio de cierre de ArgentinaDatos.
    const letrasAd = ok(letrasR);
    let panelLetras: Panel | null = null;
    if (ok(notasR) || ok(bonosR)) panelLetras = [...(ok(notasR) ?? []), ...(ok(bonosR) ?? [])];
    else if (letrasAd) panelLetras = letrasAd.letras.map((l) => ({ symbol: l.ticker, px_bid: null, px_ask: null, v: 1, q_op: 1, c: l.precioArs, pct_change: null }));
    const lecaps = panelLetras ? normalizarLecaps(panelLetras, letrasAd, hoy, feriados) : null;

    for (const parte of [cuentas, fondos, pf, lecaps]) if (parte) excluidas.push(...parte.excluidas);
    if (!cuentas && !fondos && !pf && !lecaps) throw new Error("Ninguna fuente de tasas respondió");

    const opciones: OpcionPesos[] = [
      ...(cuentas?.opciones ?? []),
      ...(fondos?.opciones ?? []),
      ...(pf?.opciones ?? []),
      ...(cau?.vigente ? opcionesCaucion(cau.cauciones, cau.fuente) : []),
      ...(lecaps ? opcionesLecap(lecaps.curva, alDia) : []),
    ];
    const ultima = (fechas: (string | undefined)[]) => fechas.filter(Boolean).sort().at(-1) ?? null;
    const fechaCuentas = ultima(cuentas?.opciones.map((o) => o.asOf) ?? []);
    const estados: DatosPesos["estados"] = {
      cuentas: { ok: !!cuentas, asOf: fechaCuentas && rueda && fechaCuentas.slice(0, 10) > rueda ? rueda : fechaCuentas },
      fondos: { ok: !!fondos, asOf: ultima(fondos?.fondos.map((f) => f.fechaVcp) ?? []) },
      plazosFijos: { ok: !!pf, asOf: pf ? alDia : null },
      cauciones: { ok: !!cau, asOf: cau?.ultimaRueda ?? null },
      lecaps: { ok: !!lecaps, asOf: lecaps ? alDia : null },
    };
    // data912 publica con demora; fuera de horario vale como cierre.
    const estadoLetras = !lecaps ? "stale" : mercadoAbierto(ahora, sinRueda) ? "delayed" : "close";
    const status = peorEstado([estadoLetras, estadoPeriodico(fechaCuentas ?? "1970-01-01", 3)]);
    return {
      data: {
        opciones,
        plazosFijos: pf?.bancos ?? [],
        fondos: fondos?.fondos ?? [],
        cauciones: { lista: cau?.cauciones ?? [], vigente: cau?.vigente ?? false, ultimaRueda: cau?.ultimaRueda ?? null, fuente: cau?.fuente ?? null },
        curva: lecaps?.curva ?? { letras: [], ajuste: [], liquidacion: hoy },
        estados,
      },
      asOf: alDia,
      status,
      excluded: excluidas,
    };
  });
}

async function cargarComparaTasas(): Promise<FondoComparaTasas[]> {
  return (await ad.fciComparaTasas()).fondos;
}
