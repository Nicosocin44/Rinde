import { GARANTIA_DEPOSITOS, PLAZO_MINIMO, PLAZO_MINIMO_UVA, PRECANCELABLE_UVA_DESDE } from "@data/ar/depositos";
import type { Pregunta } from "@/lib/activos/preguntas";
import { d, interesPlazoFijo, mesQueAjusta } from "@/lib/calculos";
import type { PlazoFijoDolares, Uva } from "@/lib/data/servicios/depositos";
import { diaYMes, dolares, nombreMes, numero, pesos, porcentaje } from "@/lib/format";

/** Las preguntas del plazo fijo en dólares y del UVA. Las reglas están en data/ar/depositos, con la norma del BCRA. */

export function preguntasPlazoFijoDolares(pf: PlazoFijoDolares | null, mayorista: number | null): Pregunta[] {
  const p: Pregunta[] = [];
  if (pf) {
    p.push({
      pregunta: "¿Cuánto paga un plazo fijo en dólares hoy?",
      respuesta: `En promedio, ${porcentaje(pf.hasta59, 2)} TNA a 30 días y ${porcentaje(pf.desde60, 2)} a 60 días o más. Es el promedio de todos los bancos entre el ${diaYMes(pf.periodo.desde)} y el ${diaYMes(pf.periodo.hasta)}: el tuyo puede pagar más o menos.`,
    });
    p.push({
      pregunta: "¿Cuánto gano con US$ 10.000 en un año?",
      respuesta: `Con la tasa promedio a más de 60 días, ${dolares(interesPlazoFijo(10_000, pf.desde60, 365).toNumber(), 0)}. Para ganar US$ 100 en un año hacen falta ${dolares(d(100).div(pf.desde60).toNumber(), 0)}.`,
    });
  }
  p.push({ pregunta: "¿Cuál es el mínimo?", respuesta: `De plazo, ${PLAZO_MINIMO} días, por regla del Banco Central. De monto, el que ponga cada banco.` });
  // Redondeado a miles: el tipo de cambio de referencia se mueve todos los días.
  const tope = mayorista ? Math.round(GARANTIA_DEPOSITOS / mayorista / 1000) * 1000 : null;
  p.push({
    pregunta: "¿Está garantizado?",
    respuesta: `Sí, hasta ${pesos(GARANTIA_DEPOSITOS, 0)} por persona, sumando todo lo que tengas en ese banco${tope ? `, alrededor de ${dolares(tope, 0)} al dólar mayorista de hoy` : ""}. Lo cubre el seguro de garantía de los depósitos (SEDESA), que pasa tus dólares a pesos para hacer la cuenta.`,
  });
  return p;
}

export function preguntasPlazoFijoUva(uva: Uva, inflaciones: { fecha: string; valor: number }[]): Pregunta[] {
  const mes = mesQueAjusta(uva.hoy.fecha);
  const inflacion = inflaciones.find((i) => i.fecha.slice(0, 7) === mes);
  return [
    {
      pregunta: "¿Qué es una UVA?",
      respuesta: `Una unidad que el Banco Central actualiza todos los días con la inflación. Hoy vale ${pesos(uva.hoy.valor, 2)}${uva.interanual !== null ? `, ${porcentaje(uva.interanual, 1)} más que hace un año` : ""}. Con $ 1.000.000 comprás ${numero(d(1_000_000).div(uva.hoy.valor).toNumber(), 2)} UVAs, y al vencimiento te las pagan al precio de ese día.`,
    },
    {
      pregunta: "¿Qué inflación me pagan?",
      respuesta: `La UVA va con atraso: del 16 de un mes al 15 del siguiente sube con la inflación del mes anterior. Hoy sube con la de ${nombreMes(`${mes}-01`)}${inflacion ? `, que fue de ${porcentaje(inflacion.valor, 1)}` : ""}. Por eso ya se conoce su valor hasta el ${diaYMes(uva.ultima.fecha)}.`,
    },
    { pregunta: "¿Cuál es el plazo mínimo?", respuesta: `${PLAZO_MINIMO_UVA} días. El plazo fijo común, en cambio, se puede hacer desde ${PLAZO_MINIMO}.` },
    {
      pregunta: "¿Puedo sacar la plata antes?",
      respuesta: `Solo si es un UVA precancelable: lo podés cortar desde el día ${PRECANCELABLE_UVA_DESDE}, y en ese caso cobrás lo que diga el contrato para la cancelación anticipada, no lo de esta cuenta. El UVA tradicional se cobra recién al vencimiento.`,
    },
    { pregunta: "¿Está garantizado?", respuesta: `Sí, hasta ${pesos(GARANTIA_DEPOSITOS, 0)} por persona, contando el capital, los intereses y el ajuste. Lo cubre el seguro de garantía de los depósitos (SEDESA).` },
  ];
}
