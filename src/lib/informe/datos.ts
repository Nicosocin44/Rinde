import { diasEntre, esHabil, sumarDias } from "@/lib/calculos";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import * as ad from "@/lib/data/adapters/argentinadatos";
import * as binance from "@/lib/data/adapters/binance";
import * as d912 from "@/lib/data/adapters/data912";
import * as yahoo from "@/lib/data/adapters/yahoo";
import { cargarSemana } from "@/lib/data/servicios/calendario";
import { cargarDiasNoHabiles } from "@/lib/data/servicios/feriados";
import { cargarMacro } from "@/lib/data/servicios/macro";
import { cargarPesos } from "@/lib/data/servicios/pesos";
import type { OpcionPesos } from "@/lib/data/types";
import { delta, numero, pesos, pesosCompacto } from "@/lib/format";
import { mejoresDelDia } from "@/lib/rankings/pesos";
import {
  barrasRanking,
  ganancia,
  inflacionEnDias,
  ordenar,
  rendimientoATasa,
  tramo,
  variacionSemana,
  type FilaRanking,
  type Periodo,
  type Punto,
  type VariacionSemana,
} from "./calculos";
import { diaCorto, diaLargo, diaMes, nombreMes } from "./fechas";
import type { Cifra, ContenidoInforme, FilaAgenda, TarjetaTasa } from "./tipos";

/**
 * Junta los números de la semana para el informe: dólares, riesgo país, Merval, tasas, inflación, el ranking de
 * "¿dónde rindió más?" y la agenda de la semana que viene. Cada fuente es independiente: si una falla, falta lo suyo
 * (una tarjeta o una fila menos), nunca el informe entero.
 */

/** El símbolo del MSCI Merval en pesos (ver cargarMerval). */
const MERVAL = "^768692-ARS-STRD";

const ok = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);

const dolarSerie = (h: { fecha: string; venta: number }[] | null): Punto[] => ordenar((h ?? []).map((p) => ({ fecha: p.fecha, valor: p.venta })));
const velasSerie = (h: { date: string; c: number }[] | null): Punto[] => ordenar((h ?? []).map((p) => ({ fecha: p.date, valor: p.c })));

const tna = (x: number) => `${numero(x * 100, 1, 0)} % TNA`;
const tono = (x: number, subirEsMalo = false): Cifra["tono"] => (Math.abs(x) < 0.0005 ? "neutro" : (x > 0) !== subirEsMalo ? "gana" : "pierde");

export type DatosSemana = Omit<ContenidoInforme, "redaccion" | "origenTexto" | "generado"> & {
  /** Lo que se le pasa a Claude además de las tarjetas: cómo se movió cada cosa día a día y diferencias ya calculadas. */
  contexto: string[];
};

export async function datosDeLaSemana(periodo: Periodo): Promise<DatosSemana> {
  const [mepR, oficialR, blueR, cclR, criptoR, macroR, pesosR, mervalR, al30R, spyR, btcR, agendaR, noHabilesR] = await Promise.allSettled([
    ad.historicoDolar("bolsa"),
    ad.historicoDolar("oficial"),
    ad.historicoDolar("blue"),
    ad.historicoDolar("contadoconliqui"),
    ad.historicoDolar("cripto"),
    cargarMacro(),
    cargarPesos(),
    yahoo.historicoDiario(MERVAL),
    d912.historico("bonds", "AL30"),
    d912.historico("cedears", "SPY"),
    binance.velasDiarias("BTC"),
    cargarSemana(periodo.proximoLunes),
    cargarDiasNoHabiles(),
  ]);

  // Solo días con rueda: ArgentinaDatos repite el último valor los fines de semana y feriados, y eso movería la base de la
  // comparación (el cierre de la semana anterior tiene que ser el último día con rueda).
  const { sinRueda } = ok(noHabilesR) ?? NO_HABILES_RESPALDO;
  const habiles = (serie: Punto[]) => serie.filter((p) => esHabil(p.fecha, sinRueda));

  const series = {
    mep: habiles(dolarSerie(ok(mepR))),
    oficial: habiles(dolarSerie(ok(oficialR))),
    blue: habiles(dolarSerie(ok(blueR))),
    ccl: habiles(dolarSerie(ok(cclR))),
    cripto: dolarSerie(ok(criptoR)),
    merval: habiles(ordenar((ok(mervalR) ?? []).map((v) => ({ fecha: v.fecha, valor: v.cierre })))),
    al30: habiles(velasSerie(ok(al30R))),
    spy: habiles(velasSerie(ok(spyR))),
  };
  // Bitcoin en pesos: el precio en dólares de cada día por el dólar cripto de ese día.
  const criptoPorFecha = new Map(series.cripto.map((p) => [p.fecha, p.valor]));
  const btc = habiles(ordenar((ok(btcR) ?? []).flatMap((v) => (criptoPorFecha.has(v.fecha) ? [{ fecha: v.fecha, valor: v.cierre * criptoPorFecha.get(v.fecha)! }] : []))));

  const macro = ok(macroR);
  const riesgo = habiles(ordenar(macro?.ok ? (macro.data.riesgoPais?.serie ?? []) : []));
  const inflacion = macro?.ok ? macro.data.inflacionMensual.at(-1) ?? null : null;
  const datosPesos = ok(pesosR);
  const opciones = datosPesos?.ok ? datosPesos.data.opciones : [];

  const v = {
    mep: variacionSemana(series.mep, periodo),
    oficial: variacionSemana(series.oficial, periodo),
    blue: variacionSemana(series.blue, periodo),
    ccl: variacionSemana(series.ccl, periodo),
    riesgo: variacionSemana(riesgo, periodo),
    merval: variacionSemana(series.merval, periodo),
    al30: variacionSemana(series.al30, periodo),
    spy: variacionSemana(series.spy, periodo),
    btc: variacionSemana(btc, periodo),
  };
  const ref = v.mep ?? v.blue ?? v.oficial;
  const base = ref?.base.fecha ?? null;
  const ultimo = ref?.fin.fecha ?? null;
  const dias = base && ultimo ? Math.max(1, diasEntre(base, ultimo)) : 7;

  // ── Las tarjetas ──
  const cifras: Cifra[] = [];
  const dolares: [Cifra["id"], string, VariacionSemana | null][] = [
    ["mep", "Dólar MEP", v.mep],
    ["oficial", "Dólar oficial", v.oficial],
    ["blue", "Dólar blue", v.blue],
    ["ccl", "Dólar CCL", v.ccl],
  ];
  const masMovido = dolares.filter((x) => x[2]).sort((a, b) => Math.abs(b[2]!.variacion) - Math.abs(a[2]!.variacion))[0]?.[0];
  for (const [id, nombre, x] of dolares) {
    if (!x) continue;
    cifras.push({ id, nombre, valor: pesos(x.fin.valor, 2).replace(/,00$/, ""), detalle: delta(x.variacion, 1), tono: tono(x.variacion), destacada: id === masMovido && Math.abs(x.variacion) >= 0.01 });
  }
  if (v.riesgo) {
    const dif = v.riesgo.fin.valor - v.riesgo.base.valor;
    cifras.push({ id: "riesgo", nombre: "Riesgo país", valor: `${numero(v.riesgo.fin.valor, 0)} puntos`, detalle: `${dif > 0 ? "+" : dif < 0 ? "−" : ""}${numero(Math.abs(dif), 0)} puntos`, tono: tono(dif, true) });
  }
  if (v.merval) cifras.push({ id: "merval", nombre: "Merval, en pesos", valor: delta(v.merval.variacion, 1), detalle: "en la semana", tono: tono(v.merval.variacion) });

  const { liquida } = mejoresDelDia(opciones);
  const comparables = opciones.filter((o) => !o.condicionEspecial);
  const mejor = (lista: OpcionPesos[]) => lista.reduce<OpcionPesos | null>((m, o) => (!m || o.tea > m.tea ? o : m), null);
  const pf = mejor(comparables.filter((o) => o.tipo === "plazo_fijo" && o.plazoDias === 30));
  const fondo = mejor(comparables.filter((o) => o.tipo === "fci" && o.liquidez === "inmediata"));
  const lecap = mejor(comparables.filter((o) => o.tipo === "lecap" && (o.plazoDias ?? 0) >= 20));
  const cauciones = datosPesos?.ok && datosPesos.data.cauciones.vigente ? datosPesos.data.cauciones.lista : [];
  const caucion = (objetivo: number) => cauciones.reduce<(typeof cauciones)[number] | null>((m, c) => (!m || Math.abs(c.plazoDias - objetivo) < Math.abs(m.plazoDias - objetivo) ? c : m), null);
  const tipoLiquida = liquida?.tipo === "cuenta" ? "cuenta" : liquida?.tipo === "fci" ? "fondo" : "billetera";
  if (liquida) cifras.push({ id: "tasa", nombre: "Mejor tasa sin plazo", valor: tna(liquida.tna), detalle: `${liquida.nombre}, ${tipoLiquida}`, tono: "neutro" });

  const agenda = agendaDe(ok(agendaR));
  if (inflacion) {
    const proxima = agenda.find((a) => /inflaci[oó]n/i.test(a.titulo) && a.pais === "AR");
    const detalle = proxima ? `la próxima sale el ${diaCorto(proxima.fecha).toLowerCase()}` : "mensual";
    cifras.push({ id: "inflacion", nombre: `Inflación de ${nombreMes(inflacion.fecha)}`, valor: `${numero(inflacion.valor * 100, 1)} %`, detalle, tono: "neutro" });
  }

  // ── ¿Dónde rindió más? ──
  const filas: FilaRanking[] = [];
  const mercado = (id: string, nombre: string, x: VariacionSemana | null, detalle?: string) => x && filas.push({ id, nombre, detalle, variacion: x.variacion });
  mercado("merval", "Merval", v.merval, "acciones argentinas, en pesos");
  mercado("blue", "Dólar blue", v.blue);
  mercado("mep", "Dólar MEP", v.mep);
  if (lecap) filas.push({ id: "lecap", nombre: lecap.nombre.startsWith("LECAP") || lecap.nombre.startsWith("BONCAP") ? lecap.nombre : `LECAP ${lecap.nombre}`, detalle: "la de mejor tasa, a su tasa", variacion: rendimientoATasa(lecap.tea, dias) });
  if (inflacion) filas.push({ id: "inflacion", nombre: "Inflación estimada", detalle: `${nombreMes(inflacion.fecha)} llevada a ${dias} días`, variacion: inflacionEnDias(inflacion.valor, dias), referencia: true });
  mercado("btc", "Bitcoin", v.btc, "en pesos, al dólar cripto");
  if (pf) filas.push({ id: "pf", nombre: "Plazo fijo a 30 días", detalle: `el mejor, ${pf.nombre}`, variacion: rendimientoATasa(pf.tea, dias) });
  const c7 = caucion(7);
  if (c7) filas.push({ id: "caucion", nombre: `Caución a ${c7.plazoDias} días`, detalle: "colocadora, en un broker", variacion: rendimientoATasa(c7.tea, dias) });
  if (liquida) filas.push({ id: "cuenta", nombre: liquida.tipo === "cuenta" ? "Cuenta remunerada" : "Sin plazo", detalle: `la mejor, ${liquida.nombre}`, variacion: rendimientoATasa(liquida.tea, dias) });
  mercado("al30", "Bono AL30", v.al30, "en pesos");
  mercado("spy", "CEDEAR SPY", v.spy, "S&P 500, en pesos");
  const ranking = barrasRanking(filas);

  // ── Con $ 1.000.000, a 30 días ──
  const tasas: TarjetaTasa[] = [];
  if (pf) tasas.push({ tipo: "Plazo fijo", quien: pf.nombre, detalle: `${tna(pf.tna)} · 30 días`, ganancia: ganancia(1_000_000, pf.tna) });
  const c30 = caucion(30);
  if (c30) tasas.push({ tipo: "Caución", quien: `Colocadora a ${c30.plazoDias} días`, detalle: `${tna(c30.tna)} · en un broker, antes de su comisión`, ganancia: ganancia(1_000_000, c30.tna) });
  if (liquida) {
    const extra = [liquida.tope !== null ? `hasta ${pesosCompacto(liquida.tope)}` : null, liquida.condicion ?? null].filter(Boolean).join(" · ");
    tasas.push({ tipo: "Sin plazo", quien: liquida.nombre, detalle: `${tna(liquida.tna)} · la sacás cuando quieras${extra ? ` · ${extra}` : ""}`, ganancia: ganancia(1_000_000, liquida.tna) });
  }
  if (fondo && fondo.id !== liquida?.id) tasas.push({ tipo: "Fondo money market", quien: fondo.nombre, detalle: `${tna(fondo.tna)} · la sacás cuando quieras${fondo.tope === null ? " · sin tope" : ""}`, ganancia: ganancia(1_000_000, fondo.tna) });

  // ── Gráficos: las últimas cuatro semanas, con la del informe sombreada ──
  const desde = sumarDias(periodo.lunes, -25);
  const mervalTramo = tramo(series.merval, desde, periodo.hasta);
  const primero = mervalTramo[0]?.valor;
  const graficos: ContenidoInforme["graficos"] = {
    dolar: {
      titulo: "El dólar, las últimas cuatro semanas",
      formato: "pesos",
      desde,
      series: [
        { nombre: "Blue", color: "#2f6fd6", puntos: tramo(series.blue, desde, periodo.hasta) },
        { nombre: "MEP", color: "#111110", puntos: tramo(series.mep, desde, periodo.hasta) },
      ],
    },
    riesgo: { titulo: "Riesgo país", formato: "entero", desde, series: [{ nombre: "Riesgo país", color: "#c2353a", puntos: tramo(riesgo, desde, periodo.hasta) }] },
    merval: {
      titulo: mervalTramo[0] ? `Merval, desde el ${diaMes(mervalTramo[0].fecha)}` : "Merval",
      formato: "porcentaje",
      desde,
      series: [{ nombre: "Merval", color: "#0b7a48", puntos: primero ? mervalTramo.map((p) => ({ fecha: p.fecha, valor: (p.valor / primero - 1) * 100 })) : [] }],
    },
  };

  const notaCifras = base ? `Variaciones contra el cierre del ${diaLargo(base)}. Dólares: precio de venta${ultimo ? ` del ${diaLargo(ultimo)}` : ""}.` : "Dólares: precio de venta.";
  const notaRanking = [
    `Plazo fijo, cuenta, caución y LECAP: lo que rinden a su tasa de hoy en esos ${dias} días (estimado).`,
    v.btc ? "Bitcoin, en pesos al dólar cripto." : "",
    inflacion ? `Inflación: la de ${nombreMes(inflacion.fecha)} (${numero(inflacion.valor * 100, 1)} % mensual) llevada a ${dias} días.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const referencias = {
    mep: v.mep?.variacion ?? null,
    plazoFijo: pf ? rendimientoATasa(pf.tea, dias) : null,
    inflacion: inflacion ? inflacionEnDias(inflacion.valor, dias) : null,
  };

  return {
    version: 1,
    semana: periodo.semana,
    lunes: periodo.lunes,
    hasta: periodo.hasta,
    base,
    ultimo,
    cifras,
    notaCifras,
    graficos,
    ranking,
    notaRanking,
    dias,
    tasas,
    agenda,
    referencias,
    contexto: contextoParaRedactar({ series, riesgo, periodo, v }),
  };
}

/** La agenda de la semana que viene: datos, tasas, feriados y vencimientos primero; después, algún balance de empresas. */
function agendaDe(r: Awaited<ReturnType<typeof cargarSemana>> | null): FilaAgenda[] {
  if (!r?.ok) return [];
  const filas: FilaAgenda[] = [];
  for (const dia of r.data.dias) {
    for (const e of dia.eventos) {
      const [titulo = e.etiqueta, ...resto] = e.detalle.split(" · ");
      // Los pronósticos de EE.UU. vienen con punto decimal ("esperado 4.3%"): al formato argentino.
      const detalle = resto.join(" · ").replace(/(\d+)\.(\d+)\s?%/g, "$1,$2 %");
      filas.push({ fecha: e.fecha, hora: e.hora, pais: e.etiqueta === "Feriado" ? "feriado" : e.pais, titulo, detalle });
    }
  }
  const empresas = r.data.dias.flatMap((dia) => dia.empresas.slice(0, 1).map((e) => ({ fecha: e.fecha, hora: e.hora, pais: e.pais, titulo: e.detalle.split(" · ")[0] ?? e.etiqueta, detalle: e.ticker ? `(${e.ticker})` : "" }) as FilaAgenda));
  const orden = (a: FilaAgenda, b: FilaAgenda) => a.fecha.localeCompare(b.fecha) || (a.hora ?? "99").localeCompare(b.hora ?? "99");
  return [...filas, ...empresas.slice(0, Math.max(0, 9 - filas.length))].sort(orden);
}

/** Cómo se movió cada cosa día a día, y diferencias ya calculadas: para que Claude no tenga que hacer cuentas. */
function contextoParaRedactar({ series, riesgo, periodo, v }: { series: Record<string, Punto[]>; riesgo: Punto[]; periodo: Periodo; v: Record<string, VariacionSemana | null> }): string[] {
  const desde = sumarDias(periodo.lunes, -3);
  const dia = (serie: Punto[], f: (x: number) => string) =>
    tramo(serie, desde, periodo.hasta)
      .map((p) => `${diaCorto(p.fecha)}: ${f(p.valor)}`)
      .join("; ");
  const lineas = [
    `Dólar MEP día a día: ${dia(series.mep!, (x) => pesos(x, 2))}`,
    `Dólar blue día a día: ${dia(series.blue!, (x) => pesos(x, 0))}`,
    `Dólar oficial día a día: ${dia(series.oficial!, (x) => pesos(x, 2))}`,
    `Riesgo país día a día: ${dia(riesgo, (x) => `${numero(x, 0)} puntos`)}`,
  ];
  if (v.merval) lineas.push(`Merval en pesos día a día (puntos): ${dia(series.merval!, (x) => numero(x, 0))}`);
  const brecha = (a: VariacionSemana | null, b: VariacionSemana | null, nombreA: string, nombreB: string) => {
    if (!a || !b) return;
    const antes = a.base.valor / b.base.valor - 1;
    const ahora = a.fin.valor / b.fin.valor - 1;
    lineas.push(
      `Diferencia entre el ${nombreA} y el ${nombreB}: ${pesos(a.fin.valor - b.fin.valor, 0)} (${delta(ahora, 1)}) al cierre de la semana; ${pesos(a.base.valor - b.base.valor, 0)} (${delta(antes, 1)}) al cierre anterior.`,
    );
  };
  brecha(v.blue ?? null, v.mep ?? null, "blue", "MEP");
  brecha(v.mep ?? null, v.oficial ?? null, "MEP", "oficial");
  brecha(v.ccl ?? null, v.mep ?? null, "CCL", "MEP");
  return lineas.filter((l) => !l.endsWith(": "));
}
