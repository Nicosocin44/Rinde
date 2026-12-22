import { diasEntre, diferenciaMensual, habilesEntre, teaCapitalizacionDiaria, VENTANA_COBROS_DIAS } from "@/lib/calculos";
import type { PosicionValuada, SinReinvertir } from "@/lib/calculos";
import type { OpcionPesos } from "@/lib/data/types";
import { diaCercano, fechaCorta, pesos, porcentaje, puntos } from "@/lib/format";

/**
 * Motor de ideas: "¿dónde rendiría más mi plata?". Reglas deterministas, testeadas y explicables
 * (PRODUCTO.md §8). Cada idea trae la cuenta a la vista y el disclaimer. Nunca dice "comprá" ni "vendé".
 * REGLA DE NEUTRALIDAD: no conoce el registro de afiliados.
 */

export type Idea = {
  id: string;
  regla: "liquidez" | "vencimiento" | "vencido" | "sin_reinvertir" | "curva" | "perdida_real" | "concentracion" | "moneda";
  titulo: string;
  /** La cuenta, en una o dos líneas. */
  cuenta: string;
  /** Impacto en pesos por mes, si aplica (para ordenar). */
  impactoMensual?: number;
  enlace?: { etiqueta: string; href: string };
};

export const DISCLAIMER_IDEAS = "Es una comparación, no una recomendación.";

export type EntradaIdeas = {
  posiciones: PosicionValuada[];
  total: number;
  hoy: string;
  feriados: ReadonlySet<string>;
  mejorLiquida: OpcionPesos | null;
  mejorPlazoFijo30: OpcionPesos | null;
  lecaps: OpcionPesos[];
  /** Rendimiento de la cartera en pesos desde el inicio (TWR) y la inflación del mismo período. */
  rendimientoArs: number | null;
  inflacionPeriodo: number | null;
  mesesPeriodo: number;
  /** Objetivo de pesos en la cartera (0 a 1), si la persona lo fijó. */
  objetivoPesos: number | null;
  /** Lo cobrado por ventas, dividendos y cupones que todavía no se volvió a invertir. */
  sinReinvertir?: SinReinvertir | null;
};

/** Menos que esto por mes no vale el aviso. */
const EXTRA_MINIMO = 500;
/** Un plazo fijo o una letra que venció hace más que esto ya no se recuerda. */
const VENCIDO_MAXIMO_DIAS = 60;

export function generarIdeas(e: EntradaIdeas): Idea[] {
  const ideas: Idea[] = [];

  /** Cuánto más por mes daría `monto` en la mejor opción sin plazo (hasta su tope), contra lo que rinde hoy. */
  const extraMensual = (monto: number, teaActual: number, mejor: OpcionPesos) => diferenciaMensual(Math.min(monto, mejor.tope ?? Infinity), teaActual, mejor.tea).toNumber();

  // 1. Liquidez mejorable: saldo en billetera o cuenta con TNA ≥ 2 pp por debajo de la mejor con liquidez inmediata, o
  //    sin tasa (el efectivo de la cuenta del broker, por ejemplo).
  if (e.mejorLiquida) {
    const mejor = e.mejorLiquida;
    for (const p of e.posiciones) {
      if (p.activo.tipo !== "billetera" || p.activo.moneda !== "ARS") continue;
      // La plata ya está en la mejor: la diferencia sería contra la tasa vieja que cargó la persona.
      if (p.activo.proveedorId && p.activo.proveedorId === mejor.proveedorId) continue;
      const tna = p.activo.tna ?? 0;
      if (mejor.tna - tna < 0.02) continue;
      const monto = p.valorArs.toNumber();
      const extra = extraMensual(monto, tna ? teaCapitalizacionDiaria(tna).toNumber() : 0, mejor);
      if (extra < EXTRA_MINIMO) continue;
      const hoy = tna ? `Rinden ${porcentaje(tna, 1)} TNA; en` : p.activo.tna === undefined ? "Los cargaste sin una tasa. Si hoy no rinden nada, en" : "Hoy no rinden nada; en";
      ideas.push({
        id: `liquidez-${p.activoId}`,
        regla: "liquidez",
        titulo: `Tus ${pesos(monto)} en ${p.activo.nombre} podrían rendir más`,
        cuenta: `${hoy} ${mejor.nombre} rendirían ${porcentaje(mejor.tna, 1)}${tna ? "" : " TNA"}, también disponibles al instante: son ≈\u00a0${pesos(extra, 0)} más por mes.`,
        impactoMensual: extra,
        enlace: { etiqueta: "Ver todas las opciones", href: "/pesos/billeteras" },
      });
    }
  }

  // 1 bis. Cobros sin reinvertir: ventas, dividendos y cupones en pesos que no se usaron en otra compra. Los cobros en
  //        dólares no se comparan con una tasa en pesos.
  if (e.mejorLiquida && e.sinReinvertir) {
    const monto = e.sinReinvertir.ars.toNumber();
    const extra = extraMensual(monto, 0, e.mejorLiquida);
    if (extra >= EXTRA_MINIMO) {
      ideas.push({
        id: "sin-reinvertir",
        regla: "sin_reinvertir",
        titulo: `Cobraste ${pesos(monto, 0)} y no cargaste en qué los pusiste`,
        cuenta: `Son ventas, dividendos y cupones de los últimos ${VENTANA_COBROS_DIAS} días, menos lo que compraste después. Si siguen quietos, en ${e.mejorLiquida.nombre} rendirían ${porcentaje(e.mejorLiquida.tna, 1)} TNA, disponibles al instante: son ≈\u00a0${pesos(extra, 0)} por mes.`,
        impactoMensual: extra,
        enlace: { etiqueta: "Ver todas las opciones", href: "/pesos/billeteras" },
      });
    }
  }

  // 2. Vencimiento próximo: plazo fijo o LECAP que vence en ≤ 3 días hábiles.
  for (const p of e.posiciones) {
    const v = p.activo.vencimiento;
    if (!v || (p.activo.tipo !== "plazo_fijo" && p.activo.tipo !== "lecap") || v < e.hoy) continue;
    const habiles = habilesEntre(e.hoy, v, e.feriados);
    if (habiles > 3) continue;
    const mejor = e.mejorPlazoFijo30;
    ideas.push({
      id: `vencimiento-${p.activoId}`,
      regla: "vencimiento",
      titulo: `Tu ${p.activo.tipo === "plazo_fijo" ? "plazo fijo" : p.activo.nombre} vence ${diaCercano(v, e.hoy)}`,
      cuenta: mejor
        ? `Cobrás ${pesos(p.valorArs.toNumber())}. Hoy la mejor tasa a 30 días es ${porcentaje(mejor.tna, 1)} TNA en ${mejor.nombre}${p.activo.tna ? ` (la tuya era ${porcentaje(p.activo.tna, 1)})` : ""}.`
        : `Cobrás ${pesos(p.valorArs.toNumber())}.`,
      enlace: { etiqueta: "Comparar tasas a 30 días", href: "/pesos/plazo-fijo" },
    });
  }

  // 2 bis. Ya venció y sigue cargado: la plata está quieta, o la cartera quedó desactualizada.
  for (const p of e.posiciones) {
    const v = p.activo.vencimiento;
    if (!v || (p.activo.tipo !== "plazo_fijo" && p.activo.tipo !== "lecap") || v >= e.hoy || diasEntre(v, e.hoy) > VENCIDO_MAXIMO_DIAS) continue;
    const monto = p.valorArs.toNumber();
    const extra = e.mejorLiquida ? extraMensual(monto, 0, e.mejorLiquida) : 0;
    const quieta = e.mejorLiquida && extra >= EXTRA_MINIMO ? ` Si esa plata quedó quieta, en ${e.mejorLiquida.nombre} son ≈\u00a0${pesos(extra, 0)} por mes.` : "";
    ideas.push({
      id: `vencido-${p.activoId}`,
      regla: "vencido",
      titulo: `Tu ${p.activo.tipo === "plazo_fijo" ? "plazo fijo" : p.activo.nombre} venció el ${fechaCorta(v)}`,
      cuenta: `Eran ≈\u00a0${pesos(monto, 0)} y siguen en tu cartera.${quieta} Si lo renovaste o ya la usaste, cargalo y tu cartera queda al día.`,
      ...(quieta ? { impactoMensual: extra } : {}),
      enlace: { etiqueta: "Comparar opciones", href: "/pesos/simulador" },
    });
  }

  // 3. Curva contra plazo fijo: una LECAP rinde ≥ 1,5 pp más que el mejor plazo fijo a plazo parecido (informativa).
  const tienePlazoFijo = e.posiciones.some((p) => p.activo.tipo === "plazo_fijo");
  if (tienePlazoFijo && e.mejorPlazoFijo30) {
    const lecap = e.lecaps.filter((l) => l.plazoDias !== null && l.plazoDias >= 20 && l.plazoDias <= 75).sort((a, b) => b.tea - a.tea)[0];
    if (lecap && lecap.tea - e.mejorPlazoFijo30.tea >= 0.015) {
      ideas.push({
        id: `curva-${lecap.id}`,
        regla: "curva",
        titulo: `A ${lecap.plazoDias} días, una letra rinde más que el plazo fijo`,
        cuenta: `La ${lecap.nombre} rinde ${porcentaje(lecap.tea, 1)} TEA contra ${porcentaje(e.mejorPlazoFijo30.tea, 1)} del mejor plazo fijo a 30 días. Requiere cuenta en un broker y no tiene garantía de depósitos.`,
        enlace: { etiqueta: "Ver la curva de LECAPs", href: "/pesos/lecaps" },
      });
    }
  }

  // 4. Pérdida real: el rendimiento en pesos del período quedó por debajo de la inflación.
  if (e.rendimientoArs !== null && e.inflacionPeriodo !== null && e.mesesPeriodo >= 3 && e.rendimientoArs < e.inflacionPeriodo) {
    ideas.push({
      id: "perdida-real",
      regla: "perdida_real",
      titulo: "Tu cartera rindió menos que la inflación",
      cuenta: `En los últimos ${e.mesesPeriodo} meses rindió ${porcentaje(e.rendimientoArs, 1)} en pesos y la inflación fue ${porcentaje(e.inflacionPeriodo, 1)}.`,
      enlace: { etiqueta: "Ver dónde rinde más", href: "/#donde-rinde" },
    });
  }

  // 5. Concentración: un instrumento por encima del 40 % (informativa, sin juicio).
  if (e.total > 0) {
    for (const p of e.posiciones) {
      const f = p.valorArs.toNumber() / e.total;
      if (f > 0.4 && e.posiciones.length > 1) {
        ideas.push({ id: `concentracion-${p.activoId}`, regla: "concentracion", titulo: `El ${porcentaje(f, 0)} de tu cartera está en un solo activo`, cuenta: `${p.activo.nombre} pesa ${porcentaje(f, 1)} del total.` });
      }
    }
  }

  // 6. Moneda: exposición en pesos lejos del objetivo que fijó la persona (± 10 pp).
  if (e.objetivoPesos !== null && e.total > 0) {
    const enPesos = e.posiciones.filter((p) => p.activo.moneda === "ARS").reduce((s, p) => s + p.valorArs.toNumber(), 0) / e.total;
    if (Math.abs(enPesos - e.objetivoPesos) >= 0.1) {
      ideas.push({
        id: "moneda",
        regla: "moneda",
        titulo: `Tu objetivo era ${porcentaje(e.objetivoPesos, 0)} en pesos y hoy estás en ${porcentaje(enPesos, 0)}`,
        cuenta: `Es una diferencia de ${puntos(enPesos - e.objetivoPesos, 0)} contra tu objetivo de ${porcentaje(e.objetivoPesos, 0)} en pesos y ${porcentaje(1 - e.objetivoPesos, 0)} en dólares.`,
      });
    }
  }

  const prioridad: Record<Idea["regla"], number> = { vencimiento: 0, vencido: 1, liquidez: 2, sin_reinvertir: 3, perdida_real: 4, curva: 5, moneda: 6, concentracion: 7 };
  return ideas.sort((a, b) => prioridad[a.regla] - prioridad[b.regla] || (b.impactoMensual ?? 0) - (a.impactoMensual ?? 0));
}
