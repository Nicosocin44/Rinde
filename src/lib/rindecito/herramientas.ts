import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  aporteParaLlegar,
  d,
  gananciaConTope,
  interesPlazoFijo,
  MESES_MAXIMOS,
  mesesEntre,
  objetivoAjustado,
  sumarMeses,
  tasaPorPeriodo,
  teaCapitalizacionDiaria,
  teaDesdeTem,
  valorFuturo,
  type FechaISO,
  type InstrumentoMeta,
} from "@/lib/calculos";
import type { CotizacionDolar, TipoDolar } from "@/lib/data/types";
import { dolares, mesAnio, pesos, porcentaje } from "@/lib/format";
import type { MetaContada } from "@/lib/metas/contada";
import { aInstrumento, lugarEnFrase, type LugarConTasa } from "@/lib/metas/donde";
import { SIN_INVERTIR } from "@/lib/metas/instrumentos";
import { buscarLugares } from "@/lib/metas/lugares-de-hoy";
import type { SupuestosMeta } from "@/lib/metas/supuestos";

/**
 * Las herramientas de Rindecito. Solo leen datos del sitio o hacen cuentas: ninguna escribe, manda nada afuera ni
 * busca en internet. Las cuentas son las mismas funciones (decimal.js) que usan las calculadoras del sitio.
 * Las tasas entran en porcentaje (32,5 % → 32.5), como las lee el modelo en la foto del día.
 */

const DOLARES = ["oficial", "mep", "ccl", "blue", "cripto", "tarjeta", "mayorista"] as const satisfies readonly TipoDolar[];
const monto = z.number().finite().positive().max(1e12);
const tasa = z.number().finite().min(-100).max(2000);

const ticker = z.object({ ticker: z.string().trim().regex(/^[A-Za-z0-9.]{1,12}$/) });

export const ESQUEMAS = {
  buscar_activo: ticker,
  ver_balances: ticker,
  calcular_ganancia: z.object({
    monto,
    dias: z.number().int().min(1).max(3650),
    opciones: z
      .array(z.object({ nombre: z.string().trim().min(1).max(80), tasa, tipo: z.enum(["tna", "tea", "tem"]), tope: monto.nullish() }))
      .min(1)
      .max(6),
  }),
  interes_compuesto: z.object({
    capital_inicial: z.number().finite().min(0).max(1e12),
    aporte_mensual: z.number().finite().min(0).max(1e11),
    tasa,
    tipo: z.enum(["tea", "tem"]),
    meses: z.number().int().min(1).max(600),
  }),
  convertir_moneda: z.object({ monto, de: z.enum(["ARS", "USD"]), dolar: z.enum(DOLARES) }),
  calcular_meta: z
    .object({
      nombre: z.string().trim().min(1).max(60).nullish(),
      objetivo: monto,
      moneda: z.enum(["ARS", "USD"]),
      meses: z.number().int().min(1).max(MESES_MAXIMOS).nullish(),
      fecha: z
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/)
        .nullish(),
      ahorrado: z.number().finite().min(0).max(1e12).nullish(),
      lugar: z.string().trim().min(1).max(120).nullish(),
      tasa: tasa.nullish(),
      tipo_tasa: z.enum(["tna", "tea"]).nullish(),
    })
    .refine((e) => e.meses != null || e.fecha != null, { message: "Falta para cuándo es la meta: meses o fecha." }),
} as const;

export type NombreHerramienta = keyof typeof ESQUEMAS;
export const esHerramienta = (n: string): n is NombreHerramienta => Object.hasOwn(ESQUEMAS, n);

export const HERRAMIENTAS: Anthropic.Tool[] = [
  {
    name: "buscar_activo",
    description:
      "Busca un activo por su ticker en los datos de Rinde: CEDEARs y acciones de BYMA (precio en pesos, variación del día, del último mes y del último año), bonos en dólares (precio, TIR, duration), LECAPs y BONCAPs (precio, TEA, TEM) y cripto (BTC, ETH, USDT, USDC). Usala cuando te pregunten por un ticker que no está en la foto del día o por la variación del mes o del año. Devuelve también la página de Rinde donde está.",
    input_schema: {
      type: "object",
      properties: { ticker: { type: "string", description: "El ticker, por ejemplo GGAL, AAPL, AL30, S30J7 o BTC." } },
      required: ["ticker"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: "ver_balances",
    description:
      "Trae los balances de una empresa que cotiza en Rinde (CEDEARs y acciones argentinas), los mismos de la sección \"Balances y resultados\" de su ficha: ingresos, ganancias y ganancia por acción del último trimestre y su variación contra el mismo trimestre del año anterior; los últimos 12 meses y el último ejercicio; márgenes, ROE, caja, deuda, liquidez, dividendos y, si se puede calcular, la valuación (PER, precio / ventas). Salen de la SEC (CEDEARs) o de la CNV (acciones argentinas). Usala cuando pregunten por resultados, ingresos, ganancias, márgenes, deuda, dividendos o el PER de una empresa. Los ETF no tienen balances.",
    input_schema: {
      type: "object",
      properties: { ticker: { type: "string", description: "El ticker en BYMA, por ejemplo MU, AAPL, MELI, GGAL o YPFD." } },
      required: ["ticker"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: "calcular_ganancia",
    description:
      "Calcula cuánto ganaría un monto en pesos en una o varias opciones durante un plazo, con las fórmulas del sitio. Usala para cualquier cuenta de rendimiento o para comparar opciones (\"¿cuánto gano con $1M en X?\", \"¿cuánto más da X que Y?\"). Para comparar opciones distintas pasá la TEA de cada una (está en la foto del día). Con tipo tna calcula interés simple durante todo el plazo, como paga un plazo fijo a ese plazo. Si la opción rinde solo hasta un monto, pasá el tope.",
    input_schema: {
      type: "object",
      properties: {
        monto: { type: "number", description: "El monto en pesos." },
        dias: { type: "integer", description: "El plazo en días corridos (30 para un mes, 365 para un año)." },
        opciones: {
          type: "array",
          description: "De una a seis opciones.",
          items: {
            type: "object",
            properties: {
              nombre: { type: "string", description: "Cómo se llama la opción, como figura en la foto." },
              tasa: { type: "number", description: "La tasa en porcentaje: 32.5 es 32,5 %." },
              tipo: { type: "string", enum: ["tna", "tea", "tem"] },
              tope: { type: "number", description: "Monto máximo que rinde esa tasa, si tiene." },
            },
            required: ["nombre", "tasa", "tipo"],
            additionalProperties: false,
          },
        },
      },
      required: ["monto", "dias", "opciones"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: "interes_compuesto",
    description:
      "Proyecta un ahorro con interés compuesto: un capital inicial más un aporte por mes, a una tasa fija durante una cantidad de meses. Devuelve el monto final, lo aportado y los intereses, en pesos nominales (sin descontar la inflación).",
    input_schema: {
      type: "object",
      properties: {
        capital_inicial: { type: "number", description: "Lo que se pone al principio, en pesos. Puede ser 0." },
        aporte_mensual: { type: "number", description: "Lo que se suma al final de cada mes, en pesos. Puede ser 0." },
        tasa: { type: "number", description: "La tasa en porcentaje: 32.5 es 32,5 %." },
        tipo: { type: "string", enum: ["tea", "tem"] },
        meses: { type: "integer", description: "Cantidad de meses." },
      },
      required: ["capital_inicial", "aporte_mensual", "tasa", "tipo", "meses"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: "convertir_moneda",
    description:
      "Pasa un monto de pesos a dólares o de dólares a pesos con la cotización de ahora del dólar que se elija. De pesos a dólares usa el precio de venta (lo que pagás); de dólares a pesos, el de compra (lo que te dan).",
    input_schema: {
      type: "object",
      properties: {
        monto: { type: "number" },
        de: { type: "string", enum: ["ARS", "USD"], description: "La moneda del monto." },
        dolar: { type: "string", enum: [...DOLARES] },
      },
      required: ["monto", "de", "dolar"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: "calcular_meta",
    description:
      "Calcula cuánto hay que ahorrar por mes para llegar a una meta (un viaje, un auto, un fondo de emergencia) en una cantidad de meses, contando lo que ya está juntado. Es la misma cuenta que la calculadora de metas de Rinde: en pesos, lo que cuesta la meta sube con la inflación esperada del REM (en dólares no). Devuelve el monto por mes sin invertir y, si pasás el lugar donde la persona pone la plata (su billetera, broker o banco), el monto por mes con la tasa que ese lugar paga hoy, que la herramienta busca sola. Si no sabés el lugar no lo inventes ni pongas uno por tu cuenta: dejalo vacío.",
    input_schema: {
      type: "object",
      properties: {
        nombre: { type: "string", description: 'Qué quiere lograr, en pocas palabras y sin montos ni fechas: "Viaje a Brasil", "Anticipo del auto", "Fondo de emergencia".' },
        objetivo: { type: "number", description: "Cuánto cuesta la meta hoy, en la moneda de la meta." },
        moneda: { type: "string", enum: ["ARS", "USD"], description: "ARS si la meta está en pesos; USD si está en dólares." },
        meses: { type: "integer", description: 'En cuántos meses es la meta: "en dos meses" es 2, "en un año" es 12. Mandá esto o fecha.' },
        fecha: { type: "string", description: "Para cuándo es la meta, AAAA-MM o AAAA-MM-DD, si la persona dio un mes o una fecha en vez de una cantidad de meses." },
        ahorrado: { type: "number", description: "Lo que ya tiene juntado para la meta, en la misma moneda. Si no lo dijo, 0." },
        lugar: { type: "string", description: 'Dónde pone la plata, tal como lo dijo la persona: "Mercado Pago", "caución en IOL", "Cocos". Solo si lo dijo.' },
        tasa: { type: "number", description: "Cuánto le paga por año ese lugar, en porcentaje, solo si la persona dijo el número: 30 es 30 %." },
        tipo_tasa: { type: "string", enum: ["tna", "tea"], description: "Si la tasa que dijo la persona es TNA o TEA. Si no lo aclaró, tna: es la que publican las billeteras." },
      },
      required: ["objetivo", "moneda"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
];

const fraccion = (p: number) => d(p).div(100);

/** Rendimiento de cada opción en el plazo, ordenado por ganancia (la única métrica: nada de afiliados). */
export function calcularGanancia(e: z.infer<(typeof ESQUEMAS)["calcular_ganancia"]>) {
  const filas = e.opciones.map((o) => {
    const t = fraccion(o.tasa);
    const ganancia =
      o.tipo === "tna"
        ? interesPlazoFijo(o.tope && e.monto > o.tope ? o.tope : e.monto, t, e.dias)
        : gananciaConTope(e.monto, o.tipo === "tea" ? t : teaDesdeTem(t), e.dias, o.tope ?? null);
    return { nombre: o.nombre, ganancia };
  });
  filas.sort((a, b) => b.ganancia.cmp(a.ganancia));
  const mejor = filas[0]!.ganancia;
  return {
    monto: pesos(e.monto),
    plazo: `${e.dias} ${e.dias === 1 ? "día" : "días"}`,
    opciones: filas.map((f) => ({
      nombre: f.nombre,
      ganancia: pesos(f.ganancia),
      monto_final: pesos(d(e.monto).plus(f.ganancia)),
      ...(filas.length > 1 && !f.ganancia.eq(mejor) ? { diferencia_con_la_que_mas_rinde: pesos(mejor.minus(f.ganancia)) } : {}),
    })),
  };
}

export function interesCompuesto(e: z.infer<(typeof ESQUEMAS)["interes_compuesto"]>) {
  const tea = e.tipo === "tea" ? fraccion(e.tasa) : teaDesdeTem(fraccion(e.tasa));
  const final = valorFuturo(e.capital_inicial, e.aporte_mensual, tasaPorPeriodo(tea, 12), e.meses);
  const aportado = d(e.capital_inicial).plus(d(e.aporte_mensual).mul(e.meses));
  return {
    monto_final: pesos(final),
    total_aportado: pesos(aportado),
    intereses: pesos(final.minus(aportado)),
    tea_usada: porcentaje(tea),
    nota: "En pesos nominales: no descuenta la inflación. Supone que la tasa se mantiene todo el plazo, y eso no está garantizado.",
  };
}

export function convertirMoneda(e: z.infer<(typeof ESQUEMAS)["convertir_moneda"]>, cotizacion: CotizacionDolar | undefined) {
  if (!cotizacion) return { error: `No tengo la cotización del dólar ${e.dolar} en este momento.` };
  if (e.de === "ARS") {
    return { resultado: dolares(d(e.monto).div(cotizacion.venta)), cotizacion_usada: `${cotizacion.nombre}, venta ${pesos(cotizacion.venta)}` };
  }
  const precio = cotizacion.compra ?? cotizacion.venta;
  return {
    resultado: pesos(d(e.monto).mul(precio)),
    cotizacion_usada: `${cotizacion.nombre}, ${cotizacion.compra !== null ? "compra" : "venta"} ${pesos(precio)}`,
  };
}

/** "2027-03" → "2027-03-01": una meta para un mes es para el principio de ese mes. */
const fechaDeMeta = (f: string): FechaISO => (f.length === 7 ? `${f}-01` : f);

/** Con un lugar que ofrece varias cosas (Cocos: el fondo y la caución) van todas, hasta este tope: elige la persona. */
const LUGARES_MAXIMOS = 5;

type EntradaMeta = z.infer<(typeof ESQUEMAS)["calcular_meta"]>;
type LugarDicho = InstrumentoMeta & { tope: number | null; condicion: string | null };

const noInvierte = (e: EntradaMeta) => e.tasa == null && /sin invertir|no la? invierto|efectivo|colch[oó]n/i.test(e.lugar ?? "");
/** Un lugar que no está en nuestra lista: el nombre y la tasa son los que dio la persona. */
const lugarPropio = (nombre: string, tea: number): LugarDicho => ({ id: `otro-${nombre.toLowerCase()}`, nombre, tipo: "otro", tea, plazoDias: null, tope: null, condicion: null });

/** Dónde dijo que pone la plata, con su tasa: la que dio ella o la de hoy de ese lugar. Vacío = no lo dijo o no la tenemos. */
function lugaresDichos(e: EntradaMeta, lugares: LugarConTasa[]): LugarDicho[] {
  if (e.tasa != null) return [lugarPropio(e.lugar ?? "Mi cuenta", (e.tipo_tasa === "tea" ? fraccion(e.tasa) : teaCapitalizacionDiaria(fraccion(e.tasa))).toNumber())];
  return e.lugar && e.moneda === "ARS" && !noInvierte(e) ? buscarLugares(e.lugar, lugares).slice(0, LUGARES_MAXIMOS) : [];
}

/** Lo que entendió Rindecito, en datos: con esto Metas arma la meta en la misma pantalla, sin pasar por el chat. */
export function metaContada(e: EntradaMeta, lugares: LugarConTasa[], hoy: FechaISO): MetaContada {
  const nombre = e.nombre ?? "Mi meta";
  const dichos = lugaresDichos(e, lugares).map(aInstrumento);
  const enPesos = e.moneda === "ARS";
  return {
    nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1),
    moneda: e.moneda,
    objetivo: e.objetivo,
    fechaObjetivo: e.meses != null ? sumarMeses(hoy, e.meses) : fechaDeMeta(e.fecha!),
    ahorrado: e.ahorrado ?? 0,
    lugares: dichos.length || !enPesos || !e.lugar ? dichos : [noInvierte(e) ? SIN_INVERTIR : aInstrumento(lugarPropio(e.lugar, 0))],
  };
}

/**
 * Cuánto poner por mes para una meta, con la misma cuenta que la página de Metas: sin invertir y, si la persona dijo dónde
 * pone la plata, con la tasa de hoy de ese lugar (o la que ella dio). Nunca se supone un lugar. En cada caso, lo ya
 * juntado rinde lo mismo que lo nuevo.
 */
export function calcularMeta(e: EntradaMeta, s: Pick<SupuestosMeta, "inflacionMensual"> & { lugares: LugarConTasa[] }, hoy: FechaISO) {
  const meses = e.meses ?? mesesEntre(hoy, fechaDeMeta(e.fecha!));
  if (meses < 1) return { error: "Para esa fecha falta menos de un mes: no da para ahorrar mes a mes. Preguntale si la meta es para otra fecha." };
  if (meses > MESES_MAXIMOS) return { error: "Esa fecha está a más de 50 años: no calculo metas tan largas." };
  const usd = e.moneda === "USD";
  const $ = (x: Parameters<typeof pesos>[0]) => (usd ? dolares(x, 0) : pesos(x, 0));
  const ahorrado = e.ahorrado ?? 0;
  const pi = usd ? 0 : (s.inflacionMensual ?? 0);
  const objetivoFinal = objetivoAjustado(e.objetivo, pi, meses);
  const quieto = aporteParaLlegar(e.objetivo, ahorrado, 0, pi, meses, 0);

  const enSuLugar = lugaresDichos(e, s.lugares).map((l) => {
    const i = tasaPorPeriodo(l.tea, 12);
    const porMes = aporteParaLlegar(e.objetivo, ahorrado, i, pi, meses, i);
    const puesto = porMes.mul(meses).plus(ahorrado);
    return {
      lugar: lugarEnFrase(l.nombre),
      tea: porcentaje(l.tea, 1),
      por_mes: $(porMes),
      total_que_pone: $(puesto),
      lo_que_rinde: $(objetivoFinal.gt(puesto) ? objetivoFinal.minus(puesto) : 0),
      ...(l.tipo === "caucion" ? { comision: "La tasa ya tiene descontada la comisión del broker." } : {}),
      ...(l.tope !== null && objetivoFinal.gt(l.tope) ? { tope: `Paga esa tasa solo hasta ${pesos(l.tope, 0)}, y esta meta lo pasa.` } : {}),
      ...(l.condicion ? { condicion: l.condicion } : {}),
    };
  });
  const falta =
    enSuLugar.length > 0 || noInvierte(e) || (usd && !e.lugar)
      ? null
      : e.lugar
        ? `No tenemos la tasa de "${e.lugar}". Decíselo y preguntale cuánto le paga por año; no uses la de otro lugar.`
        : "No dijo dónde pone la plata. Preguntale en qué billetera, broker o banco la pone, así la cuenta sale con lo que le paga; no uses uno por tu cuenta.";
  return {
    meses,
    para: mesAnio(e.meses == null && e.fecha ? fechaDeMeta(e.fecha) : sumarMeses(hoy, meses)),
    cuesta_hoy: $(e.objetivo),
    ...(pi > 0 ? { cuesta_en_esa_fecha: $(objetivoFinal), inflacion_esperada: `${porcentaje(pi, 1)} por mes (REM del BCRA)` } : {}),
    ya_juntado: $(ahorrado),
    ...(quieto.isZero() ? { ya_alcanza: "Con lo que ya juntó le alcanza, aunque no lo invierta." } : {}),
    por_mes_sin_invertir: $(quieto),
    ...(enSuLugar.length ? { en_su_lugar: enSuLugar } : {}),
    ...(falta ? { falta } : {}),
    nota: usd
      ? "Meta en dólares: no se ajusta por inflación. Son aportes iguales al final de cada mes."
      : "Son aportes iguales al final de cada mes, con la tasa y la inflación esperada de hoy, que cambian y no están garantizadas.",
  };
}
