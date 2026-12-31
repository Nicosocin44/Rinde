import { BONOS_USD } from "@data/ar/bonos-usd";
import type { ActivoQH } from "@/lib/calculadoras/cuentas";
import { aPesos, cierresAjustados, hoyAR, sumarMeses, valorEn } from "@/lib/calculos";
import { enMoneda } from "@/lib/calculos/comparar";
import * as ad from "../adapters/argentinadatos";
import * as binance from "../adapters/binance";
import * as yahoo from "../adapters/yahoo";
import { velasDe } from "./activo";
import { activoComparable } from "./comparar";
import { cargarHistorico } from "./dolar";
import { cargarMercados } from "./mercados";
import { compactar, type SerieQH } from "./que-hubiera";

/**
 * Todo lo que se puede elegir en "¿Qué hubiera pasado si…?": los CEDEARs y acciones que cotizan en BYMA (los mismos de
 * Mercados, de mayor a menor volumen), los bonos en dólares y Ether. Bitcoin no va: ya está siempre en la cuenta.
 */
export async function cargarActivosQH(): Promise<ActivoQH[]> {
  return listaQH(await mercados());
}

/** Lo que cotiza en BYMA. Sin eso no se sabe qué existe: tira error y se avisa. */
async function mercados() {
  const m = await cargarMercados();
  if (!m.ok) throw new Error(m.error);
  return m;
}

function listaQH(m: Awaited<ReturnType<typeof mercados>>): ActivoQH[] {
  const todos: ActivoQH[] = [
    ...m.data.cedears.map((c) => ({ ticker: c.ticker, nombre: c.nombre ?? c.ticker, clase: "cedear" as const })),
    ...m.data.acciones.map((a) => ({ ticker: a.ticker, nombre: a.nombre ?? a.ticker, clase: "accion" as const })),
    ...BONOS_USD.map((b) => ({ ticker: b.ticker, nombre: b.nombre, clase: "bono" as const })),
    { ticker: "ETH", nombre: "Ether", clase: "cripto" as const },
  ];
  return [...new Map(todos.map((a) => [a.ticker, a])).values()];
}

type Cierre = { fecha: string; cierre: number };
export type HistoriaQH = { clase: NonNullable<ActivoQH["clase"]>; deEeuu: boolean; serie: SerieQH };

/**
 * El precio en pesos de un activo, para la cuenta. null si no lo conocemos (no se le pregunta a ninguna fuente) o si
 * nadie publica su historia.
 *
 * CEDEARs y acciones: data912, la fuente de la ficha; si no la tiene o es corta, el mismo papel en BYMA según Yahoo y, en
 * un CEDEAR que tampoco esté ahí, la acción en EE.UU. al dólar MEP de cada día. Bonos: en dólares, con lo que pagaron reinvertido,
 * al MEP. Ether: al dólar cripto, como Bitcoin.
 */
export async function historiaDeActivo(ticker: string): Promise<HistoriaQH | null> {
  const hoy = hoyAR();
  if (ticker === "ETH") {
    const [velas, cripto] = await Promise.all([binance.velasDiarias("ETH"), ad.historicoDolar("cripto")]);
    const enPesos = aPesos(
      velas.map((v) => ({ fecha: v.fecha, cierre: v.cierre })),
      cripto.map((p) => ({ fecha: p.fecha.slice(0, 10), valor: p.venta })),
    );
    return conDatos("cripto", false, compactar(enPesos.map((p) => ({ fecha: p.fecha, valor: p.cierre })), hoy));
  }
  const m = await mercados();
  const elegido = listaQH(m).find((a) => a.ticker === ticker);
  if (!elegido?.clase) return null;
  if (elegido.clase === "cedear" || elegido.clase === "accion") {
    const { velas } = await velasDe(elegido.clase, ticker);
    const propias = velas.map((v) => ({ fecha: v.fecha, cierre: v.cierre }));
    const alcanza = propias.length > 1 && propias[0]!.fecha <= sumarMeses(hoy, -24);
    const serie = alcanza ? propias : masLarga(propias, cierresAjustados(await yahoo.historicoBYMA(ticker).catch(() => [])));
    if (serie.length > 1) {
      // El precio de hoy, si operó: la historia de un activo que casi nadie consulta puede venir de hace unos días.
      const c = m.data.cedears.find((x) => x.ticker === ticker);
      const a = m.data.acciones.find((x) => x.ticker === ticker);
      const precio = c && c.volumenArs > 0 ? c.precioArs : a && a.volumen > 0 ? a.precio : null;
      const conHoy = precio ? cierresAjustados([...serie.filter((v) => v.fecha < hoy), { fecha: hoy, cierre: precio }]) : serie;
      return conDatos(elegido.clase, false, compactar(conHoy.map((v) => ({ fecha: v.fecha, valor: v.cierre })), hoy));
    }
    if (elegido.clase === "accion") return null;
  }
  const [a, dolar] = await Promise.all([activoComparable(ticker, hoy), cargarHistorico()]);
  if (!a || !dolar.ok) return null;
  const mep = dolar.data.mep.map((p): [string, number] => [p.fecha.slice(0, 10), p.valor]);
  return conDatos(elegido.clase, a.historiaEeuu, enMoneda(a.serie, a.moneda, "ARS", mep));
}

/**
 * La otra fuente, si llega más atrás y coincide con la nuestra (menos de 5 % de diferencia) el día en que la nuestra
 * arranca y el último. Si no coincide, alguna está mal ajustada: queda la nuestra. Puro.
 */
export function masLarga(nuestra: Cierre[], otra: Cierre[]): Cierre[] {
  if (nuestra.length < 2) return otra;
  if (otra.length < 2 || otra[0]!.fecha >= nuestra[0]!.fecha) return nuestra;
  const puntos = otra.map((p) => ({ fecha: p.fecha, valor: p.cierre }));
  const coincide = [nuestra[0]!, nuestra.at(-1)!].every((p) => {
    const v = valorEn(puntos, p.fecha);
    return v !== null && Math.abs(v / p.cierre - 1) < 0.05;
  });
  return coincide ? otra : nuestra;
}

const conDatos = (clase: HistoriaQH["clase"], deEeuu: boolean, serie: SerieQH): HistoriaQH | null => (serie.length > 1 ? { clase, deEeuu, serie } : null);
