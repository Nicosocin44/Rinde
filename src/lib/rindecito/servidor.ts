import { CEDEARS } from "@data/ar/mercados";
import { textoEstado } from "@/components/ui/estado-dato";
import { hoyAR, precioParaValuar, valuar } from "@/lib/calculos";
import * as d912 from "@/lib/data/adapters/data912";
import { normalizarTicker, tipoDeActivo } from "@/lib/data/servicios/activo";
import { cargarVariacionesPeriodo } from "@/lib/data/servicios/variaciones";
import { obtenerBalances, obtenerBonos, obtenerCotizaciones, obtenerCripto, obtenerMacro, obtenerMercados, obtenerMerval, obtenerPesos } from "@/lib/data";
import { delta, fechaCorta, numero, pesos, porcentaje } from "@/lib/format";
import { balancesParaRindecito } from "./balances";
import { armarFoto } from "./foto";
import { lugaresDeHoy } from "@/lib/metas/lugares-de-hoy";
import { supuestosMeta } from "@/lib/metas/supuestos";
import type { MetaContada } from "@/lib/metas/contada";
import { ESQUEMAS, calcularGanancia, calcularMeta, convertirMoneda, interesCompuesto, metaContada, type NombreHerramienta } from "./herramientas";

/**
 * Lo que Rindecito necesita del servidor: la foto del día (memorizada unos minutos, así cada pregunta no vuelve a
 * pedir todas las fuentes) y la ejecución de las herramientas. Si una fuente falla, ese bloque dice "Sin datos".
 */

const MEMORIA_MS = 3 * 60_000;
let memoria: { hasta: number; texto: Promise<string> } | null = null;

const seguro = <T>(p: Promise<T>) => p.catch(() => null);

export function fotoDelDia(): Promise<string> {
  const ahora = Date.now();
  if (memoria && memoria.hasta > ahora) return memoria.texto;
  const texto = (async () => {
    const [dolar, pesosHoy, macro, bonos, mercados, cripto, merval] = await Promise.all([
      seguro(obtenerCotizaciones()),
      seguro(obtenerPesos()),
      seguro(obtenerMacro()),
      seguro(obtenerBonos()),
      seguro(obtenerMercados()),
      seguro(obtenerCripto()),
      seguro(obtenerMerval()),
    ]);
    return armarFoto({ ahora: new Date(), dolar, pesos: pesosHoy, macro, bonos, mercados, cripto, merval });
  })();
  memoria = { hasta: ahora + MEMORIA_MS, texto };
  texto.catch(() => (memoria = null));
  return texto;
}

const variacion = (v: number | null) => (v === null ? null : delta(v));

/** Un ticker en todo lo que mostramos. Devuelve un objeto chico con los números ya formateados. */
export async function buscarActivo(entrada: string): Promise<Record<string, unknown>> {
  const ticker = normalizarTicker(entrada);
  if (!ticker) return { error: "Ese ticker no es válido." };

  const cripto = await seguro(obtenerCripto());
  if (cripto?.ok) {
    const c = cripto.data.find((x) => x.simbolo === ticker);
    if (c) return { tipo: "cripto", nombre: c.nombre, precio: pesos(c.precioArs), precio_usd: c.precioUsd ? `US$ ${numero(c.precioUsd)}` : null, estado: textoEstado(cripto.status, cripto.asOf), pagina: "/mercados/cripto" };
  }

  const bonos = await seguro(obtenerBonos());
  if (bonos?.ok) {
    const base = ticker.replace(/[DC]$/, "");
    const b = bonos.data.bonos.find((x) => x.ticker === ticker || x.ticker === base);
    if (b) {
      return {
        tipo: "bono en dólares",
        nombre: b.nombre,
        ley: b.ley,
        vence: fechaCorta(b.vencimiento),
        precio: `US$ ${numero(b.precioUsd)} por 100 nominales`,
        tir: porcentaje(b.tir),
        duration: `${numero(b.duration, 1)} años`,
        variacion_del_dia: variacion(b.variacion),
        proximo_pago: b.proximoPago ? `${fechaCorta(b.proximoPago.fecha)}: US$ ${numero(b.proximoPago.monto)} por 100` : null,
        estado: textoEstado(bonos.status, bonos.asOf),
        pagina: "/mercados/bonos",
      };
    }
    const on = bonos.data.ons.find((x) => x.ticker === ticker);
    if (on) {
      return { tipo: "obligación negociable", emisor: on.emisor, precio_usd: on.precioUsd ? `US$ ${numero(on.precioUsd)}` : null, variacion_del_dia: variacion(on.variacion), estado: textoEstado(bonos.status, bonos.asOf), pagina: "/mercados/bonos" };
    }
  }

  const pesosHoy = await seguro(obtenerPesos());
  if (pesosHoy?.ok) {
    const l = pesosHoy.data.curva.letras.find((x) => x.ticker === ticker);
    if (l) {
      return {
        tipo: l.tipo,
        vence: fechaCorta(l.vencimiento),
        dias: l.dias,
        precio: `${numero(l.precio)} por 100 nominales`,
        tna: porcentaje(l.tna),
        tea: porcentaje(l.tea),
        tem: porcentaje(l.tem),
        ...(l.enCurva ? {} : { aviso: "Quedó fuera de la curva (por vencer, sin operaciones o con un precio atípico): su tasa puede no ser representativa." }),
        estado: textoEstado(pesosHoy.status, pesosHoy.asOf),
        pagina: "/pesos/lecaps",
      };
    }
  }

  const mercados = await seguro(obtenerMercados());
  const cedear = mercados?.ok ? mercados.data.cedears.find((x) => x.ticker === ticker) : undefined;
  const accion = mercados?.ok ? mercados.data.acciones.find((x) => x.ticker === ticker) : undefined;
  const tipo = cedear ? "cedear" : accion ? "accion" : await tipoDeActivo(ticker).catch(() => null);
  if (!tipo) return { error: `No encontré ${ticker} entre los CEDEARs, acciones, bonos, LECAPs y cripto que muestra Rinde.` };

  const precio = cedear?.precioArs ?? accion?.precio ?? null;
  const periodo = precio !== null ? (await cargarVariacionesPeriodo(tipo, [{ ticker, precio }], 4000))[ticker] : undefined;
  return {
    tipo: tipo === "cedear" ? "CEDEAR" : `acción argentina${accion ? ` (panel ${accion.panel})` : ""}`,
    nombre: cedear?.nombre ?? accion?.nombre ?? null,
    precio: precio !== null ? pesos(precio) : "Hoy no operó",
    ...(cedear?.precioUsd ? { precio_usd_implicito: `US$ ${numero(cedear.precioUsd)}` } : {}),
    variacion_del_dia: variacion(cedear?.variacion ?? accion?.variacion ?? null),
    variacion_ultimo_mes: variacion(periodo?.mes ?? null),
    variacion_ultimo_anio: variacion(periodo?.anio ?? null),
    ...(mercados?.ok ? { estado: textoEstado(mercados.status, mercados.asOf) } : {}),
    pagina: `/activo/${ticker}`,
  };
}

/** Corre una herramienta con la entrada ya validada. Nunca tira: un error vuelve como texto para el modelo. */
/**
 * Los balances de una empresa, con el mismo precio para la valuación que la ficha: para un CEDEAR, el de una acción en
 * EE.UU. (data912); para una acción argentina, el de hoy en BYMA pasado a dólares al mayorista.
 */
export async function verBalances(entrada: string): Promise<Record<string, unknown>> {
  const ticker = normalizarTicker(entrada);
  if (!ticker) return { error: "Ese ticker no es válido." };
  const mercados = await seguro(obtenerMercados());
  const accion = mercados?.ok ? mercados.data.acciones.find((x) => x.ticker === ticker) : undefined;
  const esCedear = mercados?.ok ? mercados.data.cedears.some((x) => x.ticker === ticker) : false;
  const tipo = esCedear ? "cedear" : accion ? "accion" : await tipoDeActivo(ticker).catch(() => null);
  if (!tipo) return { error: `No encontré ${ticker} entre los CEDEARs y las acciones que muestra Rinde.` };
  const sector = CEDEARS[ticker]?.sector ?? null;
  const pagina = `/activo/${ticker}`;
  if (sector === "ETF") return { error: `${ticker} es un ETF: no tiene balances propios.`, pagina };

  const r = await obtenerBalances(ticker, tipo, sector);
  if (!r.ok || !r.data.resumen) return { error: `No tengo los balances de ${ticker}: la empresa no los presenta en la SEC ni en la CNV con sus números en formato de datos.`, pagina };
  const b = r.data.resumen;

  const [usa, cot] = await Promise.all([
    tipo === "cedear" && b.fuente === "sec" ? d912.panel("usa_stocks").catch(() => []) : Promise.resolve([]),
    b.fuente === "cnv" ? seguro(obtenerCotizaciones()) : Promise.resolve(null),
  ]);
  const enUsa = usa.find((p) => p.symbol === ticker);
  const precioUsd = precioParaValuar(b, {
    precioAccionUsd: enUsa?.c && enUsa.c > 0 ? enUsa.c : null,
    precioAccionArs: accion?.precio ?? null,
    mayorista: cot?.ok ? (cot.data.find((x) => x.id === "mayorista")?.venta ?? null) : null,
  });
  const v = precioUsd ? valuar(b, precioUsd) : null;
  return balancesParaRindecito(b, ticker, v && precioUsd ? { v, precioUsd } : null);
}

/** `meta`: solo con calcular_meta, y solo si la cuenta se pudo hacer. Es lo que usa la página de Metas. */
export async function ejecutar(nombre: NombreHerramienta, entrada: unknown): Promise<{ texto: string; error: boolean; meta?: MetaContada }> {
  try {
    let salida: unknown;
    let meta: MetaContada | undefined;
    switch (nombre) {
      case "buscar_activo":
        salida = await buscarActivo(ESQUEMAS.buscar_activo.parse(entrada).ticker);
        break;
      case "ver_balances":
        salida = await verBalances(ESQUEMAS.ver_balances.parse(entrada).ticker);
        break;
      case "calcular_ganancia":
        salida = calcularGanancia(ESQUEMAS.calcular_ganancia.parse(entrada));
        break;
      case "interes_compuesto":
        salida = interesCompuesto(ESQUEMAS.interes_compuesto.parse(entrada));
        break;
      case "convertir_moneda": {
        const e = ESQUEMAS.convertir_moneda.parse(entrada);
        const cot = await seguro(obtenerCotizaciones());
        salida = convertirMoneda(e, cot?.ok ? cot.data.find((c) => c.id === e.dolar) : undefined);
        break;
      }
      case "calcular_meta": {
        const e = ESQUEMAS.calcular_meta.parse(entrada);
        const [p, m] = await Promise.all([seguro(obtenerPesos()), seguro(obtenerMacro())]);
        const opciones = p?.ok ? p.data.opciones : null;
        const { inflacionMensual } = supuestosMeta(opciones, m?.ok ? m.data.rem?.proximos12m : null);
        const lugares = opciones ? lugaresDeHoy(opciones) : [];
        const cuenta = calcularMeta(e, { inflacionMensual, lugares }, hoyAR());
        if (!("error" in cuenta)) meta = metaContada(e, lugares, hoyAR());
        salida = cuenta;
        break;
      }
    }
    return { texto: JSON.stringify(salida), error: false, meta };
  } catch {
    return { texto: JSON.stringify({ error: "No pude hacer esa consulta en este momento." }), error: true };
  }
}
