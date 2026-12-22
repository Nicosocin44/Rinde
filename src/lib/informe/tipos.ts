import type { Idea } from "@/lib/insights/reglas";
import type { FechaISO } from "@/lib/calculos";
import type { BarraRanking, Punto } from "./calculos";

/** Una tarjeta de "los números de la semana". Los textos ya van formateados (es-AR). */
export type Cifra = {
  id: "mep" | "oficial" | "blue" | "ccl" | "riesgo" | "merval" | "tasa" | "inflacion";
  nombre: string;
  valor: string;
  /** Variación de la semana, o una aclaración corta ("Brubank, cuenta"). */
  detalle: string | null;
  tono: "gana" | "pierde" | "neutro";
  /** La que más se movió de las cuatro del dólar va en negro. */
  destacada?: boolean;
};

export type SerieGrafico = { nombre: string; color: string; puntos: Punto[] };

export type Grafico = { titulo: string; series: SerieGrafico[]; formato: "pesos" | "entero" | "porcentaje"; desde: FechaISO };

export type TarjetaTasa = { tipo: string; quien: string; detalle: string; ganancia: number };

export type FilaAgenda = { fecha: FechaISO; hora?: string; pais: "AR" | "US" | "feriado"; titulo: string; detalle: string };

export type CategoriaNoticia = "Gobierno" | "Dólar" | "Tasas" | "Bonos" | "Acciones" | "Cripto" | "Economía" | "Mundo";

export type NoticiaInforme = {
  categoria: CategoriaNoticia;
  titulo: string;
  resumen: string;
  fuentes: { medio: string; url: string; fecha: string }[];
};

/** Lo que escribe Claude (o, si falla, el armado automático con los mismos datos). */
export type Redaccion = {
  titulo: string;
  bajada: string;
  destacado: string;
  /** Una línea para la vista previa del mail. */
  resumenMail: string;
  noticias: NoticiaInforme[];
};

/** El informe de una semana: igual para todos los usuarios. Se guarda en la tabla `informes`. */
export type ContenidoInforme = {
  version: 1;
  semana: FechaISO;
  lunes: FechaISO;
  hasta: FechaISO;
  /** Cierre contra el que se comparan las variaciones (el último día hábil antes del lunes). */
  base: FechaISO | null;
  /** Último día con cotizaciones de la semana. */
  ultimo: FechaISO | null;
  generado: string;
  cifras: Cifra[];
  /** Debajo de las tarjetas: contra qué cierre se compara. */
  notaCifras: string;
  graficos: { dolar: Grafico; riesgo: Grafico; merval: Grafico };
  /** Debajo del ranking: cómo se estimó cada fila. */
  notaRanking: string;
  ranking: BarraRanking[];
  /** Días corridos entre `base` y `ultimo`, para las tasas y la inflación del ranking. */
  dias: number;
  tasas: TarjetaTasa[];
  agenda: FilaAgenda[];
  /** Para comparar cada cartera: lo que hicieron el MEP, el plazo fijo y la inflación estimada en la semana. */
  referencias: { mep: number | null; plazoFijo: number | null; inflacion: number | null };
  redaccion: Redaccion;
  origenTexto: "claude" | "automatico";
};

export type FilaCartera = { nombre: string; valor: number; variacion: number | null };

/** La página de la cartera de cada usuario. null si no tiene cartera en su cuenta. */
export type CarteraInforme = {
  total: number;
  variacion: number;
  contraMep: number | null;
  contraPlazoFijo: number | null;
  contraInflacion: number | null;
  filas: FilaCartera[];
  /** Vencimientos y cobros de las próximas semanas, en una línea. */
  proximos: string | null;
  /** Qué se puede hacer con lo que hay en la cartera (las ideas de Mi cartera que tienen algo para hacer). */
  ideas: Pick<Idea, "titulo" | "cuenta" | "enlace">[];
} | null;
