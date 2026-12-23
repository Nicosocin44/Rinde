import { evaluarMeta, type ContextoMeta, type EstadoMeta, type InstrumentoMeta, type Meta } from "@/lib/calculos/metas";
import { pesos, porcentaje } from "@/lib/format";

/**
 * Dónde pone la plata cada persona. La cuenta de una meta sale de ahí y no de "la mejor opción del día": si no lo dijo,
 * no se suma rendimiento. La lista de lugares con su tasa se arma en el servidor (`lugares-de-hoy.ts`).
 */

export type GrupoLugar = "billetera" | "broker" | "fondo" | "banco" | "letra";

/** Un lugar para poner la plata, con lo que rinde hoy. Es un instrumento más lo que hace falta para elegirlo y explicarlo. */
export type LugarConTasa = InstrumentoMeta & {
  grupo: GrupoLugar;
  proveedorId: string;
  /** Hasta qué saldo paga esa tasa. null = sin tope. */
  tope: number | null;
  /** Lo que pide para pagarla (plan sueldo, consumo mínimo…). null = nada. */
  condicion: string | null;
};

/** En el orden en que se ofrecen. */
export const GRUPOS_LUGAR: { grupo: GrupoLugar; nombre: string }[] = [
  { grupo: "billetera", nombre: "Billeteras" },
  { grupo: "broker", nombre: "Brokers" },
  { grupo: "fondo", nombre: "Otros fondos" },
  { grupo: "banco", nombre: "Bancos" },
  { grupo: "letra", nombre: "Letras del Tesoro" },
];

/** Una letra vence y no se renueva sola: sirve para cargar plata, no para decir dónde va lo de cada mes. */
export const paraElPlan = (lugares: LugarConTasa[]) => lugares.filter((l) => l.grupo !== "letra");

/** Lo que se guarda en la meta: el instrumento, sin los datos de hoy que se vuelven a buscar cada vez. */
export const aInstrumento = ({ id, nombre, tipo, tea, plazoDias }: InstrumentoMeta): InstrumentoMeta => ({ id, nombre, tipo, tea, plazoDias: plazoDias ?? null });

/** Los que no salen de nuestros datos: su tasa es la que puso la persona, no puede quedar vieja. */
const PROPIOS = new Set(["efectivo", "dolares", "otro"]);

export type LugarDelPlan = {
  /** null = solo se sabe la tasa (metas viejas, donde se escribía a mano). */
  nombre: string | null;
  tipo: string;
  tea: number;
  tope: number | null;
  /** "ultimo": no lo eligió, es donde puso plata la última vez. */
  origen: "elegido" | "ultimo" | "tasa";
  /** true si hoy no tenemos la tasa de ese lugar y va la última que vimos. */
  vieja: boolean;
};

/** Dónde puso plata la última vez (los retiros no cuentan). */
export function ultimoLugar(meta: Pick<Meta, "aportes">): InstrumentoMeta | null {
  return meta.aportes.reduce<Meta["aportes"][number] | null>((u, a) => (a.monto > 0 && (!u || a.fecha > u.fecha || (a.fecha === u.fecha && (a.cargado ?? "") >= (u.cargado ?? ""))) ? a : u), null)?.instrumento ?? null;
}

/**
 * De dónde sale la tasa de lo que se va a poner: el lugar que eligió la persona, con su tasa de hoy; si no eligió, donde
 * puso plata la última vez. null = no lo sabemos, y no se supone nada.
 */
export function lugarDelPlan(meta: Pick<Meta, "aportes" | "teaManual" | "lugar">, lugares: LugarConTasa[]): LugarDelPlan | null {
  if (!meta.lugar && meta.teaManual !== null) return { nombre: null, tipo: "otro", tea: meta.teaManual, tope: null, origen: "tasa", vieja: false };
  const i = meta.lugar ?? ultimoLugar(meta);
  if (!i) return null;
  const hoy = lugares.find((l) => l.id === i.id);
  return {
    nombre: hoy?.nombre ?? i.nombre,
    tipo: i.tipo,
    tea: hoy?.tea ?? i.tea,
    tope: hoy?.tope ?? null,
    origen: meta.lugar ? "elegido" : "ultimo",
    vieja: !hoy && !PROPIOS.has(i.tipo),
  };
}

export type MetaDeHoy = { meta: Meta; estado: EstadoMeta; lugar: LugarDelPlan | null };

/**
 * Una meta con las tasas de hoy: lo que ponga de acá en adelante rinde lo que paga su lugar (0 si no lo dijo). La
 * comparación con lo mejor de hoy mira solo la plata que ya está puesta, así que no depende del lugar elegido.
 */
export function evaluarConLugar(meta: Meta, lugares: LugarConTasa[], contexto: ContextoMeta, hoy: string): MetaDeHoy {
  const lugar = lugarDelPlan(meta, lugares);
  const estado = evaluarMeta({ ...meta, teaManual: lugar?.tea ?? 0 }, contexto, hoy);
  const { comparacion } = evaluarMeta({ ...meta, teaManual: null }, contexto, hoy);
  return { meta, lugar, estado: { ...estado, comparacion } };
}

/** "Mercado Pago · Mercado Fondo" adentro de una frase: "Mercado Pago (Mercado Fondo)"; "IOL (caución a 7 días)". */
export function lugarEnFrase(nombre: string): string {
  const [quien, ...resto] = nombre.split(" · ");
  if (!resto.length) return nombre;
  const que = resto.join(" · ").replace(/^(Caución|Plazo|Cuenta remunerada|Frascos)/, (x) => x.toLowerCase());
  return `${quien} (${que})`;
}

/** Con qué se hizo la cuenta, para el renglón de la tarjeta: "En Mercado Pago, al 21,6 %". */
export function lugarCorto(l: LugarDelPlan | null): string {
  if (!l) return "Sin sumar rendimiento";
  if (l.nombre === null) return `Con tu tasa, ${porcentaje(l.tea, 1)} al año`;
  if (l.tipo === "efectivo") return "Sin invertirla";
  if (l.tipo === "dolares") return "En dólares guardados";
  return `En ${l.nombre.split(" · ")[0]}, al ${porcentaje(l.tea, 1)}`;
}

/** Lo mismo, entero: sigue a "Son $ 30.000 por mes". `hasta`: lo que va a costar la meta, para avisar si pasa el tope. */
export function lugarExplicado(l: LugarDelPlan | null, hasta: number): string {
  if (!l) return "sin sumar rendimiento, porque todavía no dijiste dónde la ponés.";
  if (l.nombre === null) return `a la tasa que escribiste, ${porcentaje(l.tea, 1)} al año.`;
  const comoAntes = l.origen === "ultimo" ? ", como la última vez" : "";
  if (l.tipo === "efectivo") return `sin invertirla${comoAntes}.`;
  if (l.tipo === "dolares") return `en dólares guardados${comoAntes}, que no rinden.`;
  const tasa = `${porcentaje(l.tea, 1)} al año${l.tipo === "caucion" ? ", ya sin la comisión" : ""}`;
  const donde = `en ${lugarEnFrase(l.nombre)}${l.origen === "ultimo" ? ", donde la pusiste la última vez" : ""}`;
  const rinde = l.vieja ? `${donde}. La última tasa que vimos ahí es ${tasa}.` : l.origen === "ultimo" ? `${donde}. Hoy rinde ${tasa}.` : `${donde}, que ${l.tipo === "otro" ? "según nos dijiste" : "hoy"} rinde ${tasa}.`;
  return l.tope !== null && hasta > l.tope ? `${rinde} Paga eso hasta ${pesos(l.tope, 0)}: lo que pase de ahí rinde menos o nada.` : rinde;
}
