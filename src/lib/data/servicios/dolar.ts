import { pais } from "@/config/countries/ar";
import { resolverProveedor } from "@data/ar/proveedores";
import { brecha, spread } from "@/lib/calculos";
import { aUTC, esHabil } from "@/lib/calculos/fechas";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import * as ad from "../adapters/argentinadatos";
import * as comparadolar from "../adapters/comparadolar";
import * as criptoya from "../adapters/criptoya";
import * as dolarapi from "../adapters/dolarapi";
import { conRespaldo, ultimoDato } from "../cache";
import { estadoEnVivo, peorEstado } from "../freshness";
import { FUENTES, type ActivoDolar, type CotizacionDolar, type Excluido, type Fuente, type ProveedorDolar, type PuntoSerie, type RankingDolar, type TipoDolar } from "../types";
import { elegirDolarFinanciero, mediana, type PrecioDolar } from "../validacion";
import type { z } from "zod";
import type { comparaDolarSchema, criptoyaDolarSchema, criptoyaExchangesSchema, dolarApiSchema } from "../schemas";

const CASAS: Record<string, { id: TipoDolar; nombre: string; descripcion: string; historico: string }> = {
  oficial: { id: "oficial", nombre: "Oficial", descripcion: "En el banco, para cualquier persona", historico: "oficial" },
  bolsa: { id: "mep", nombre: "MEP", descripcion: "Comprando y vendiendo un bono en un broker", historico: "bolsa" },
  contadoconliqui: { id: "ccl", nombre: "CCL", descripcion: "Contado con liquidación: dólares afuera del país", historico: "contadoconliqui" },
  blue: { id: "blue", nombre: "Blue", descripcion: "Mercado informal", historico: "blue" },
  cripto: { id: "cripto", nombre: "Cripto", descripcion: "Comprando USDT o USDC en un exchange", historico: "cripto" },
  tarjeta: { id: "tarjeta", nombre: "Tarjeta", descripcion: "Consumos en el exterior con tarjeta (con percepciones)", historico: "tarjeta" },
  mayorista: { id: "mayorista", nombre: "Mayorista", descripcion: "Entre bancos y empresas; referencia del BCRA", historico: "mayorista" },
};

export const ORDEN_DOLARES: TipoDolar[] = ["oficial", "mep", "ccl", "blue", "cripto", "tarjeta", "mayorista"];

type HistoricoDolar = Awaited<ReturnType<typeof ad.historicoDolar>>;

/** El día local ("2026-12-24") de una hora de la fuente. */
const diaLocal = (asOf: string) => new Date(new Date(asOf).getTime() + pais.utcOffset * 3_600_000).toISOString().slice(0, 10);

/** El último cierre de un día anterior a `fecha`. */
function cierreAnterior(historico: HistoricoDolar, fecha: string): number | null {
  const anterior = historico.findLast((p) => p.fecha < fecha);
  return anterior && anterior.venta > 0 ? anterior.venta : null;
}

// ───────────────────────── MEP y CCL: validación y respaldo ─────────────────────────

type Financiero = "mep" | "ccl";
const esFinanciero = (id: TipoDolar): id is Financiero => id === "mep" || id === "ccl";

/** Con qué se controlan (y, si hace falta, se reemplazan) el MEP y el CCL de DolarAPI. */
export type RespaldosDolar = {
  /** El precio de CriptoYa, si está al día. */
  criptoya?: Partial<Record<Financiero, PrecioDolar>>;
  /** Lo último que mostramos, ya validado. */
  previas?: CotizacionDolar[];
};

/**
 * El MEP y el CCL de CriptoYa (con AL30, contado inmediato). Publica un solo precio, sin puntas. CriptoYa deja publicados
 * precios de hace meses cuando un bono no opera, así que uno desactualizado no cuenta.
 */
export function financierosDeCriptoYa(r: z.infer<typeof criptoyaDolarSchema>, ahora: Date = new Date()): NonNullable<RespaldosDolar["criptoya"]> {
  const salida: NonNullable<RespaldosDolar["criptoya"]> = {};
  for (const id of ["mep", "ccl"] as const) {
    const { price, timestamp } = r[id].al30.ci;
    if (!price || price <= 0 || !(timestamp > 0)) continue;
    const asOf = new Date(timestamp * 1000).toISOString();
    if (estadoEnVivo(asOf, ahora) !== "stale") salida[id] = { venta: price, compra: null, asOf };
  }
  return salida;
}

/** El último precio válido: lo que mostrábamos recién o, si es más nuevo, el último cierre guardado (a la hora en que cierra el mercado). */
function ultimoValido(previa: CotizacionDolar | undefined, historico: HistoricoDolar): PrecioDolar | null {
  const cierre = historico.findLast((p) => p.venta > 0 && esHabil(p.fecha, NO_HABILES_RESPALDO.sinRueda));
  const deCierre: PrecioDolar | null = cierre
    ? { venta: cierre.venta, compra: cierre.compra && cierre.compra > 0 ? cierre.compra : null, asOf: new Date(aUTC(cierre.fecha) + (pais.mercado.cierra - pais.utcOffset) * 3_600_000).toISOString() }
    : null;
  if (previa && (!deCierre || Date.parse(previa.asOf) > Date.parse(deCierre.asOf))) return { venta: previa.venta, compra: previa.compra, asOf: previa.asOf };
  return deCierre;
}

/**
 * Normaliza DolarAPI + histórico de ArgentinaDatos en cotizaciones con variación, brecha y sparkline. El MEP y el CCL
 * pasan antes por `elegirDolarFinanciero`: si el de DolarAPI no es creíble, sale el de CriptoYa o el último válido.
 */
export function normalizarCotizaciones(
  actuales: z.infer<typeof dolarApiSchema>,
  historicos: Map<string, HistoricoDolar>,
  respaldos: RespaldosDolar = {},
): { cotizaciones: CotizacionDolar[]; excluidos: Excluido[] } {
  const oficial = actuales.find((c) => c.casa === "oficial");
  const cotizaciones: CotizacionDolar[] = [];
  const excluidos: Excluido[] = [];
  for (const [casa, meta] of Object.entries(CASAS)) {
    const c = actuales.find((x) => x.casa === casa);
    const hist = historicos.get(meta.historico) ?? [];
    let precio: PrecioDolar | null = c && c.venta > 0 ? { venta: c.venta, compra: c.compra && c.compra > 0 && casa !== "tarjeta" ? c.compra : null, asOf: c.fechaActualizacion } : null;
    let respaldo: CotizacionDolar["respaldo"];
    if (esFinanciero(meta.id)) {
      const alternativa = respaldos.criptoya?.[meta.id] ?? null;
      const dia = precio ?? alternativa;
      const elegido = elegirDolarFinanciero(
        {
          principal: precio,
          alternativa,
          cierreAnterior: dia ? cierreAnterior(hist, diaLocal(dia.asOf)) : null,
          ultimoValido: ultimoValido(respaldos.previas?.find((p) => p.id === meta.id), hist),
        },
        pais.bandas.dolarFinanciero,
      );
      precio = elegido.precio;
      if (elegido.motivo) excluidos.push({ id: `${meta.nombre} de DolarAPI`, reason: elegido.motivo });
      if (elegido.origen === "otra_fuente" || elegido.origen === "ultimo_valido") respaldo = elegido.origen;
    }
    if (!precio) continue;
    const fecha = diaLocal(precio.asOf);
    const cierre = cierreAnterior(hist, fecha);
    const serie = hist.slice(-30).map((p) => p.venta);
    // El último punto de la sparkline es el valor actual.
    if (serie.length > 0 && hist[hist.length - 1]!.fecha >= fecha) serie[serie.length - 1] = precio.venta;
    else serie.push(precio.venta);
    cotizaciones.push({
      id: meta.id,
      nombre: meta.nombre,
      descripcion: meta.descripcion,
      venta: precio.venta,
      compra: precio.compra,
      // Un precio que no es de ahora no tiene "variación del día".
      variacion: respaldo === "ultimo_valido" || cierre === null ? null : precio.venta / cierre - 1,
      brecha: oficial && oficial.venta > 0 && meta.id !== "oficial" ? brecha(precio.venta, oficial.venta).toNumber() : null,
      serie,
      asOf: precio.asOf,
      ...(respaldo ? { respaldo } : {}),
    });
  }
  return { cotizaciones: cotizaciones.sort((a, b) => ORDEN_DOLARES.indexOf(a.id) - ORDEN_DOLARES.indexOf(b.id)), excluidos };
}

const CLAVE_COTIZACIONES = "dolar:cotizaciones";

export async function cargarCotizaciones() {
  return conRespaldo<CotizacionDolar[]>(CLAVE_COTIZACIONES, [FUENTES.dolarapi, FUENTES.criptoya, FUENTES.argentinadatos], async () => {
    const [actuales, criptoYa, ...hist] = await Promise.all([
      dolarapi.dolaresActuales(),
      criptoya.dolar().then((r) => financierosDeCriptoYa(r)).catch(() => ({})),
      ...Object.values(CASAS).map((c) => ad.historicoDolar(c.historico).catch(() => [] as HistoricoDolar)),
    ]);
    const historicos = new Map(Object.values(CASAS).map((c, i) => [c.historico, hist[i] ?? []]));
    const previas = ultimoDato<CotizacionDolar[]>(CLAVE_COTIZACIONES)?.data;
    const { cotizaciones: data, excluidos } = normalizarCotizaciones(actuales, historicos, { criptoya: criptoYa, previas });
    if (data.length === 0) throw new Error("DolarAPI no devolvió cotizaciones válidas");
    const asOf = data.map((c) => c.asOf).sort().at(-1)!;
    // El dólar oficial y el mayorista no se mueven fuera del horario bancario; usamos el estado del MEP como referencia.
    const mep = data.find((c) => c.id === "mep");
    if (mep?.respaldo === "ultimo_valido") return { data, asOf: mep.asOf, status: "stale", excluded: excluidos };
    return { data, asOf, status: estadoEnVivo(mep?.asOf ?? asOf), excluded: excluidos };
  });
}

/** Serie histórica larga (para el gráfico de /dolar): MEP, oficial, blue y la brecha MEP/oficial. */
export async function cargarHistorico() {
  return conRespaldo<{ mep: PuntoSerie[]; oficial: PuntoSerie[]; blue: PuntoSerie[]; brecha: PuntoSerie[] }>(
    "dolar:historico",
    [FUENTES.argentinadatos],
    async () => {
      const [mep, oficial, blue] = await Promise.all([ad.historicoDolar("bolsa"), ad.historicoDolar("oficial"), ad.historicoDolar("blue")]);
      const aSerie = (h: HistoricoDolar) => h.filter((p) => p.venta > 0).map((p) => ({ fecha: p.fecha, valor: p.venta }));
      const oficialPorFecha = new Map(oficial.map((p) => [p.fecha, p.venta]));
      const brechaSerie = mep
        .filter((p) => oficialPorFecha.has(p.fecha) && oficialPorFecha.get(p.fecha)! > 0)
        .map((p) => ({ fecha: p.fecha, valor: p.venta / oficialPorFecha.get(p.fecha)! - 1 }));
      const ultima = mep.at(-1)?.fecha ?? new Date().toISOString();
      return { data: { mep: aSerie(mep), oficial: aSerie(oficial), blue: aSerie(blue), brecha: brechaSerie }, asOf: ultima, status: "close" };
    },
  );
}

// ───────────────────────── Ranking por proveedor ─────────────────────────

type Exchanges = z.infer<typeof criptoyaExchangesSchema>;

const TIPOS_BANCARIOS = new Set(["banco", "casa_de_cambio", "billetera"]);

/**
 * Proveedores que CriptoYa publica pero donde la gente no puede ir a comprar: no tienen web ni app propia.
 * Bytelime S.A.S. es una casa de cambio registrada en el BCRA, pero bytelime.com es un dominio a la venta y no tiene app
 * con su nombre (operaba las compras de dólares de otras apps, como Manteca). En un ranking para decidir dónde comprar,
 * una opción a la que no se puede ir confunde. (24/11/2026)
 */
const SIN_DONDE_COMPRAR = new Set(["bytelime"]);

/** Ids de ComparaDolar → los nuestros (data/ar/proveedores.ts). Los que no están acá no se suman. */
const IDS_COMPARADOLAR: Record<string, string> = {
  balanz: "balanz",
  "banco-bica": "bica",
  "banco-ciudad": "ciudad",
  "banco-columbia": "columbia",
  "banco-hipotecario": "hipotecario",
  "banco-nacion": "bna",
  "banco-provincia": "bapro",
  "banco-santa-cruz": "santacruz",
  "banco-supervielle": "supervielle",
  bancor: "bancor",
  "brubank-ultra": "brubank",
  // El dólar oficial de Cocos (ex Banco Voii). La fila "cocos" de ComparaDolar es otra cosa: el MEP del broker.
  "cocos-bank": "cocosbank",
  icbc: "icbc",
  plus: "pluscambio",
  reba: "reba",
  tiendadolar: "tiendadolar",
  uala: "uala",
};

type FilaComparaDolar = z.infer<typeof comparaDolarSchema>[number];

/**
 * Pasa el dólar oficial de ComparaDolar al formato de CriptoYa, para validarlo con las mismas reglas. Sin comisiones
 * aparte: el precio publicado es el final. Se descartan las entidades que ComparaDolar marca como desactualizadas y
 * las que no reconocemos. Las que tienen condiciones ("Solo para clientes Ultra") se devuelven aparte.
 */
export function oficialDeComparaDolar(filas: FilaComparaDolar[]): { cotizaciones: Exchanges; condiciones: Record<string, string> } {
  const cotizaciones: Exchanges = {};
  const condiciones: Record<string, string> = {};
  for (const f of filas) {
    const id = IDS_COMPARADOLAR[f.slug];
    if (!id || f.usdType.toLowerCase() !== "oficial" || f.stale) continue;
    if (!(f.ask && f.ask > 0) || !(f.bid && f.bid > 0)) continue;
    const time = Date.parse(f.lastSeenAt) / 1000;
    if (!Number.isFinite(time)) continue;
    cotizaciones[id] = { ask: f.ask, totalAsk: f.ask, bid: f.bid, totalBid: f.bid, time };
    if (f.conditions?.trim()) condiciones[id] = f.conditions.trim();
  }
  return { cotizaciones, condiciones };
}

/**
 * Junta dos fuentes del mismo dólar: por cada entidad queda la de CriptoYa si está al día y, si no (no la tiene o hace
 * más de `maxEdadSeg` que no la actualiza), la de la segunda fuente.
 */
export function combinarCotizaciones(principal: Exchanges, segunda: Exchanges, ahora: Date, maxEdadSeg: number): Exchanges {
  const ahoraSeg = ahora.getTime() / 1000;
  const salida: Exchanges = { ...principal };
  for (const [id, c] of Object.entries(segunda)) {
    const actual = salida[id];
    if (!actual || ahoraSeg - actual.time > maxEdadSeg || !(actual.totalAsk > 0)) salida[id] = c;
  }
  return salida;
}

/**
 * Normaliza las cotizaciones de CriptoYa en un ranking comparable:
 *  - excluye los que no tienen dónde comprar (SIN_DONDE_COMPRAR);
 *  - excluye cotizaciones viejas, puntas en cero, puntas cruzadas y precios atípicos (> 25 % de la mediana);
 *  - separa los P2P (precio de un aviso, depende de la contraparte) como "condiciones especiales";
 *  - separa también los que tienen `condiciones` (por ejemplo, solo para un tipo de cliente).
 */
export function normalizarRanking(
  activo: ActivoDolar,
  cotizaciones: Exchanges,
  ahora: Date,
  extrasEspeciales: RankingDolar["especiales"] = [],
  condiciones: Record<string, string> = {},
): { ranking: RankingDolar; excluidos: Excluido[] } {
  const excluidos: Excluido[] = [];
  const maxEdadSeg = activo === "USD" ? pais.frescura.proveedorMaxHoras * 3600 : pais.frescura.criptoMaxMin * 60;
  const ahoraSeg = ahora.getTime() / 1000;
  const candidatos: ProveedorDolar[] = [];
  for (const [id, c] of Object.entries(cotizaciones)) {
    const proveedor = resolverProveedor(id, activo === "USD" ? "banco" : "exchange");
    if (SIN_DONDE_COMPRAR.has(proveedor.id)) {
      excluidos.push({ id: proveedor.nombre, reason: "No tiene web ni app propia donde comprar" });
      continue;
    }
    if (!(c.totalAsk > 0) || !(c.totalBid > 0)) {
      excluidos.push({ id: proveedor.nombre, reason: "No publica precio de compra o de venta" });
      continue;
    }
    if (ahoraSeg - c.time > maxEdadSeg) {
      excluidos.push({ id: proveedor.nombre, reason: `Cotización desactualizada (${Math.round((ahoraSeg - c.time) / 3600)} h)` });
      continue;
    }
    if (c.totalBid > c.totalAsk * 1.001) {
      excluidos.push({ id: proveedor.nombre, reason: "Puntas cruzadas: paga más de lo que cobra" });
      continue;
    }
    const s = spread(c.totalAsk, c.totalBid).toNumber();
    if (s > pais.bandas.spreadDolarMax) {
      excluidos.push({ id: proveedor.nombre, reason: "Spread fuera de rango" });
      continue;
    }
    candidatos.push({
      id: proveedor.id,
      nombre: proveedor.nombre,
      tipo: TIPOS_BANCARIOS.has(proveedor.tipo) || proveedor.tipo === "p2p" || proveedor.tipo === "exchange" ? (proveedor.tipo as ProveedorDolar["tipo"]) : "exchange",
      compras: c.totalAsk,
      vendes: c.totalBid,
      pizarraCompra: c.ask,
      pizarraVenta: c.bid,
      spread: s,
      costoMil: c.totalAsk * 1000,
      recibisMil: c.totalBid * 1000,
      opera247: proveedor.opera247 ?? false,
      ...(proveedor.aclaracion ? { aclaracion: proveedor.aclaracion } : {}),
      asOf: new Date(c.time * 1000).toISOString(),
    });
  }
  const med = mediana(candidatos.map((c) => c.compras));
  const comparables: ProveedorDolar[] = [];
  const especiales: RankingDolar["especiales"] = [...extrasEspeciales];
  const vistos = new Set<string>();
  for (const c of candidatos) {
    if (Math.abs(c.compras / med - 1) > pais.bandas.desvioDolar || Math.abs(c.vendes / med - 1) > pais.bandas.desvioDolar) {
      excluidos.push({ id: c.nombre, reason: "Precio atípico: se aleja más de 25 % de la mediana" });
      continue;
    }
    if (vistos.has(c.id)) {
      excluidos.push({ id: c.nombre, reason: "Duplicado" });
      continue;
    }
    vistos.add(c.id);
    if (c.tipo === "p2p") especiales.push({ ...c, condicion: "Precio del mejor aviso P2P: depende de la contraparte y del medio de pago" });
    else if (condiciones[c.id]) especiales.push({ ...c, condicion: condiciones[c.id]! });
    else comparables.push(c);
  }
  const promedioCostoMil = comparables.length ? comparables.reduce((acc, p) => acc + p.costoMil, 0) / comparables.length : 0;
  return { ranking: { activo, proveedores: comparables, especiales, promedioCostoMil }, excluidos };
}

export async function cargarRanking(activo: ActivoDolar) {
  const fuentes: Fuente[] = [FUENTES.criptoya, ...(activo === "USD" ? [FUENTES.comparadolar, FUENTES.dolarapi] : [])];
  return conRespaldo<RankingDolar>(`dolar:ranking:${activo}`, fuentes, async () => {
    const ahora = new Date();
    let extras: RankingDolar["especiales"] = [];
    let condiciones: Record<string, string> = {};
    let cotizaciones: Exchanges;
    if (activo === "USD") {
      // Si una de las dos fuentes de bancos falla, el ranking sale con la otra.
      const [bancos, compara, dolares] = await Promise.all([
        criptoya.bancos().catch(() => ({}) as Exchanges),
        comparadolar.dolares().catch(() => []),
        cargarCotizaciones(),
      ]);
      const segunda = oficialDeComparaDolar(compara);
      cotizaciones = combinarCotizaciones(bancos, segunda.cotizaciones, ahora, pais.frescura.proveedorMaxHoras * 3600);
      condiciones = segunda.condiciones;
      // Solo con las dos puntas de ahora: sin punta compradora, o con un precio de otro día, no se puede comparar.
      const mep = dolares.ok ? dolares.data.find((d) => d.id === "mep") : undefined;
      if (mep?.compra && mep.respaldo !== "ultimo_valido") {
        extras = [
          {
            id: "mep-broker",
            nombre: "Dólar MEP en un broker",
            tipo: "exchange",
            compras: mep.venta,
            vendes: mep.compra,
            pizarraCompra: mep.venta,
            pizarraVenta: mep.compra,
            spread: spread(mep.venta, mep.compra).toNumber(),
            costoMil: mep.venta * 1000,
            recibisMil: mep.compra * 1000,
            opera247: false,
            asOf: mep.asOf,
            condicion: "Necesitás una cuenta en un broker. Se compra un bono en pesos y se vende en dólares; la comisión del broker va aparte.",
          },
        ];
      }
    } else {
      cotizaciones = await criptoya.exchanges(activo === "USDT" ? "usdt" : "usdc", "ars", 1);
    }
    const { ranking, excluidos } = normalizarRanking(activo, cotizaciones, ahora, extras, condiciones);
    if (ranking.proveedores.length === 0) throw new Error("Ningún proveedor pasó la validación");
    const asOf = ranking.proveedores.map((p) => p.asOf).sort().at(-1)!;
    const status = activo === "USD" ? peorEstado([estadoEnVivo(asOf)]) : estadoEnVivo(asOf, ahora, true);
    return { data: ranking, asOf, status, excluded: excluidos };
  });
}
