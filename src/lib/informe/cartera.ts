import { BONOS_USD } from "@data/ar/bonos-usd";
import { cronograma, hoyAR, sumarDias, type Activo, type Movimiento } from "@/lib/calculos";
import { vencimientoLecap } from "@/lib/cartera/activos";
import { analizarCartera } from "@/lib/cartera/valuacion";
import * as ad from "@/lib/data/adapters/argentinadatos";
import * as binance from "@/lib/data/adapters/binance";
import * as d912 from "@/lib/data/adapters/data912";
import { cargarPreciosCartera } from "@/lib/data/servicios/cartera";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { combinar, contra, ordenar, resumenCartera, variacionSemana, type Periodo, type PosicionSemana, type Punto } from "./calculos";
import { diaMes } from "./fechas";
import type { CarteraInforme, ContenidoInforme, FilaCartera } from "./tipos";

/**
 * La página "Tu cartera" del informe: la cartera que el usuario guardó en su cuenta (Supabase), valuada hoy, y cuánto
 * se movió cada posición en la semana. Solo lectura, con la clave del servidor. Si no tiene cartera en la cuenta, null.
 */

const MAXIMO_FILAS = 8;

async function leerCartera(userId: string): Promise<{ activos: Activo[]; movimientos: Movimiento[] }> {
  const sb = supabaseAdmin();
  const [a, m] = await Promise.all([
    sb.from("cartera_activos").select("datos").eq("user_id", userId).limit(1000),
    sb.from("cartera_movimientos").select("datos").eq("user_id", userId).limit(5000),
  ]);
  if (a.error) throw new Error(a.error.message);
  if (m.error) throw new Error(m.error.message);
  return { activos: (a.data ?? []).map((f) => f.datos as Activo), movimientos: (m.data ?? []).map((f) => f.datos as Movimiento) };
}

/** Cierres diarios de un activo de mercado (en su moneda). Vacío si la fuente no lo tiene. */
async function serieDiaria(a: Activo): Promise<Punto[]> {
  const t = (a.ticker ?? a.id.split(":")[1] ?? "").toUpperCase();
  const velas = (h: { date: string; c: number }[]) => ordenar(h.map((p) => ({ fecha: p.date, valor: p.c })));
  try {
    if (a.tipo === "cedear") return velas(await d912.historico("cedears", t));
    if (a.tipo === "accion") return velas(await d912.historico("stocks", t));
    if (a.tipo === "bono" || a.tipo === "on") return velas(await d912.historico("bonds", `${t}D`));
    if (a.tipo === "lecap") return velas(await d912.historico("bonds", t));
    if (a.tipo === "cripto" && (t === "BTC" || t === "ETH")) return ordenar((await binance.velasDiarias(t)).map((v) => ({ fecha: v.fecha, valor: v.cierre })));
  } catch {
    return [];
  }
  return [];
}

const etiqueta = (a: Activo) => (a.ticker && !a.nombre.toUpperCase().includes(a.ticker.toUpperCase()) ? `${a.nombre} · ${a.ticker}` : a.nombre);

/** Vencimientos y cobros de los próximos 45 días, en una línea ("Vence: LECAP S30E7 el 30/1. Cobros: AL30 el 9/1."). */
function proximos(activos: readonly Activo[], hoy: string): string | null {
  const hasta = sumarDias(hoy, 45);
  const vencen: string[] = [];
  const cobros: string[] = [];
  for (const a of activos) {
    const venc = a.tipo === "lecap" ? vencimientoLecap(a.ticker ?? "") : a.tipo === "plazo_fijo" ? a.vencimiento : undefined;
    if (venc && venc >= hoy && venc <= hasta) vencen.push(`${etiqueta(a)} el ${diaMes(venc)}`);
    if (a.tipo === "bono") {
      const def = BONOS_USD.find((b) => b.ticker === (a.ticker ?? "").toUpperCase());
      const pago = def ? cronograma(def).find((f) => f.fecha >= hoy && f.fecha <= hasta) : undefined;
      if (pago) cobros.push(`${def!.ticker} el ${diaMes(pago.fecha)}`);
    }
  }
  const partes = [vencen.length ? `Vence: ${vencen.join(", ")}.` : "", cobros.length ? `Cobros: ${cobros.join(", ")}.` : ""].filter(Boolean);
  return partes.length ? partes.join(" ") : null;
}

export async function carteraDelUsuario(userId: string, c: ContenidoInforme): Promise<CarteraInforme> {
  const { activos, movimientos } = await leerCartera(userId);
  if (!activos.length || !movimientos.length) return null;
  const hoy = hoyAR();
  const periodo: Pick<Periodo, "lunes" | "hasta"> = { lunes: c.lunes, hasta: c.hasta };
  const [precios, mepH] = await Promise.all([cargarPreciosCartera(activos.map((a) => a.id)), ad.historicoDolar("bolsa").catch(() => [])]);
  const analisis = analizarCartera(activos, movimientos, precios, hoy);
  const mep = variacionSemana(ordenar(mepH.map((p) => ({ fecha: p.fecha, valor: p.venta }))), periodo)?.variacion ?? null;

  const posiciones: PosicionSemana[] = await Promise.all(
    analisis.posiciones.map(async (p) => {
      const a = p.activo;
      // Lo que cotiza en dólares se valúa al MEP: en pesos, se mueve con su precio y con el MEP.
      const enPesos = (x: number | null) => (x === null ? null : a.moneda === "USD" ? (mep === null ? null : combinar(x, mep)) : x);
      let variacion: number | null = null;
      if (a.tipo === "billetera" || a.tipo === "plazo_fijo") variacion = a.tna ? (a.tna * c.dias) / 365 : null;
      else if (a.tipo === "efectivo_usd" || (a.tipo === "cripto" && /^(USDT|USDC)$/i.test(a.ticker ?? ""))) variacion = mep;
      else if (a.tipo !== "fci") variacion = enPesos(variacionSemana(await serieDiaria(a), periodo)?.variacion ?? null);
      return { nombre: etiqueta(a), valorArs: p.valorArs.toNumber(), variacion };
    }),
  );
  const resumen = resumenCartera(posiciones);
  if (!resumen) return null;

  // Las posiciones más grandes; el resto, juntas en una fila.
  const filas: FilaCartera[] = resumen.posiciones.slice(0, MAXIMO_FILAS).map((p) => ({ nombre: p.nombre, valor: p.valorArs, variacion: p.variacion }));
  const resto = resumen.posiciones.slice(MAXIMO_FILAS);
  if (resto.length) {
    const r = resumenCartera(resto.map((p) => ({ ...p, variacion: p.variacion ?? 0 })));
    if (r) filas.push({ nombre: `Otros ${resto.length} activos`, valor: r.total, variacion: r.variacion });
  }

  const ref = c.referencias;
  return {
    total: resumen.total,
    variacion: resumen.variacion,
    contraMep: ref.mep !== null ? contra(resumen.variacion, ref.mep) : null,
    contraPlazoFijo: ref.plazoFijo !== null ? contra(resumen.variacion, ref.plazoFijo) : null,
    contraInflacion: ref.inflacion !== null ? contra(resumen.variacion, ref.inflacion) : null,
    filas,
    proximos: proximos(activos, hoy),
  };
}

