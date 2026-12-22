import { diasEntre, sumarMeses, type EstadoMeta, type Meta } from "@/lib/calculos";
import { dinero, mesAnio, mesLargo, porcentaje } from "@/lib/format";
import type { HitoDelPlan } from "./plan";

/** "bien" y "llegaste" van con tilde; "atencion", con su ícono; "neutro", sin nada. Nunca solo con color. */
export type TonoMeta = "bien" | "atencion" | "neutro" | "llegaste";

export type ComoVenis = {
  tono: TonoMeta;
  /** La respuesta: "Vas bien." */
  titulo: string;
  /** Con qué números, y qué se puede hacer si no alcanza. Nunca un reto. */
  detalle: string;
  /** Para la tarjeta de la lista: "Llegás a tiempo". */
  corto: string;
  /** true si mover la fecha es una salida. */
  moverFecha: boolean;
  /** Pasó un mes sin cargar nada: la pregunta para retomar. */
  aviso: string | null;
};

const NOMBRE_HITO: Record<string, string> = { "0.25": "el 25 %", "0.5": "la mitad", "0.75": "el 75 %", "1": "la meta" };

/** El avance para mostrar: nunca "100 %" si todavía falta, ni "0 %" si ya hay algo juntado. */
export function avanceEnTexto(e: Pick<EstadoMeta, "avance" | "cumplida">): string {
  if (e.cumplida) return porcentaje(1, 0);
  if (e.avance > 0 && e.avance < 0.01) return porcentaje(Math.max(0.001, e.avance), 1);
  return porcentaje(Math.min(0.99, e.avance), 0);
}

/** Lo que se dice al cargar plata: si con eso pasó un hito, se nombra; si no, alcanza con confirmar. */
export function mensajeDeAporte(antes: Pick<EstadoMeta, "avance">, despues: Pick<EstadoMeta, "avance">, monto: number): string {
  if (monto < 0) return "Anotado. El plan ya está al día.";
  const pasado = [0.75, 0.5, 0.25].find((p) => antes.avance < p && despues.avance >= p);
  return pasado ? `Sumado. Pasaste ${NOMBRE_HITO[String(pasado)]}.` : "Sumado. El plan ya está al día.";
}

/** Lo que falta juntar, a precios de hoy. */
export const loQueFalta = (e: Pick<EstadoMeta, "objetivoHoy" | "saldo">) => Math.max(0, e.objetivoHoy - e.saldo);

/**
 * Cómo venís, en una frase. Mira una sola cosa: si con lo que la persona dijo que pone por mes llega a su fecha. Antes la
 * pantalla mostraba además la diferencia contra un plan ideal, y una misma meta podía decir "a tiempo" y "atrasado".
 */
export function comoVenis(meta: Meta, e: EstadoMeta, hoy: string, hitos: HitoDelPlan[] = []): ComoVenis {
  const $ = (x: number) => dinero(x, meta.moneda, 0);
  const aviso = e.controlPendiente ? `Pasaron ${e.diasDesdeMovimiento} días desde lo último que cargaste. ¿Cuánto pusiste?` : null;
  const con = (x: Omit<ComoVenis, "aviso" | "moverFecha"> & { moverFecha?: boolean; aviso?: string | null }): ComoVenis => ({ moverFecha: false, aviso, ...x });

  if (e.cumplida) {
    const gano = Math.round(e.ganancia) > 0;
    return con({
      tono: "llegaste",
      titulo: `Juntaste ${$(e.saldo)}.`,
      detalle: gano ? `${$(e.aportado)} los pusiste vos y ${$(e.ganancia)} los dieron tus inversiones.` : "Todo salió de lo que fuiste poniendo.",
      corto: "Llegaste",
      aviso: null,
    });
  }
  if (meta.fechaObjetivo < hoy) {
    return con({ tono: "atencion", titulo: `Tu fecha era ${mesLargo(meta.fechaObjetivo)}.`, detalle: "Elegí otra y te digo cuánto poner por mes para llegar.", corto: "Elegí otra fecha", moverFecha: true, aviso: null });
  }
  if (e.mesesRestantes === 0) {
    return con({ tono: "neutro", titulo: "Queda menos de un mes.", detalle: `Te faltan ${$(loQueFalta(e))}. Si necesitás más tiempo, podés mover la fecha.`, corto: "Queda menos de un mes", moverFecha: true });
  }
  if (e.aporteNecesario <= 0) {
    return con({ tono: "bien", titulo: "Ya está encaminada.", detalle: "Lo que tenés llega solo a tu fecha, si sigue rindiendo como hoy.", corto: "Llega sin que pongas más" });
  }

  const faltaPorMes = Math.round(e.aporteNecesario) - Math.round(meta.aporteMensual);
  const llegaBien = e.llegaEnFecha || (meta.aporteMensual > 0 && faltaPorMes <= 0);
  if (meta.aportes.length === 0 && (meta.aporteMensual === 0 || llegaBien)) {
    return con({ tono: "neutro", titulo: "Todo listo para arrancar.", detalle: "Cuando sumes la primera plata, acá ves cómo avanza.", corto: "Sin plata todavía" });
  }
  if (meta.aporteMensual === 0) {
    const proximo = hitos.find((h) => !h.listo);
    const falta = proximo ? e.objetivoHoy * proximo.proporcion - e.saldo : 0;
    return con({
      tono: "neutro",
      titulo: "Vas sumando.",
      detalle: proximo && falta > 0 ? `Te faltan ${$(falta)} para ${NOMBRE_HITO[String(proximo.proporcion)]}.` : "Cada vez falta menos.",
      corto: `Para ${mesAnio(meta.fechaObjetivo)}`,
    });
  }
  if (llegaBien) {
    const proximo = hitos.find((h) => !h.listo && h.mes !== null && h.mes > 0 && h.proporcion < 1);
    return con({
      tono: "bien",
      titulo: "Vas bien.",
      detalle: `Con los ${$(meta.aporteMensual)} que ponés por mes llegás a tiempo.${proximo ? ` Lo próximo es ${NOMBRE_HITO[String(proximo.proporcion)]}, en ${mesLargo(sumarMeses(hoy, proximo.mes!))}.` : ""}`,
      corto: "Llegás a tiempo",
    });
  }
  if (e.mesesConTuAporte === null) {
    return con({
      tono: "atencion",
      titulo: `Con ${$(meta.aporteMensual)} por mes todavía no alcanza.`,
      detalle: `Lo que cuesta sube más rápido que lo que juntás. Con ${$(faltaPorMes)} más por mes llegás en tu fecha.`,
      corto: "Todavía no alcanza",
      moverFecha: true,
    });
  }
  const llegada = sumarMeses(hoy, e.mesesConTuAporte);
  if (diasEntre(meta.fechaObjetivo, llegada) < 31) {
    return con({ tono: "neutro", titulo: "Estás muy cerca.", detalle: `Llegás unos días después de tu fecha. Con ${$(faltaPorMes)} más por mes, llegás justo.`, corto: "Llegás unos días después" });
  }
  return con({
    tono: "atencion",
    titulo: `A este ritmo llegás en ${mesLargo(llegada)}.`,
    detalle: `Con ${$(faltaPorMes)} más por mes llegás en tu fecha. También podés moverla.`,
    corto: `Llegás en ${mesAnio(llegada)}`,
    moverFecha: true,
  });
}
