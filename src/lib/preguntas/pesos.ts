import { GARANTIA_DEPOSITOS, PLAZO_MINIMO, PLAZO_MINIMO_UVA } from "@data/ar/depositos";
import type { Pregunta } from "@/lib/activos/preguntas";
import { d, interesPlazoFijo, teaDesdeTna, teaEfectivaConTope } from "@/lib/calculos";
import type { Lecap, OpcionPesos, PlazoFijoBanco } from "@/lib/data/types";
import { enumerar, numero, pesos, pesosCompacto, porcentaje } from "@/lib/format";

/**
 * Las preguntas de las pantallas de Pesos: lo que la gente escribe en Google, contestado con las tasas de hoy. Si falta un
 * dato, esa pregunta no va. Es información con la cuenta a la vista, nunca una recomendación.
 */

const MILLON = 1_000_000;
const GARANTIA = `Sí, hasta ${pesos(GARANTIA_DEPOSITOS, 0)} por persona, contando capital e intereses: lo cubre el seguro de garantía de los depósitos (SEDESA). Quedan afuera los que pagan muy por encima de la tasa de referencia del Banco Central.`;

/** La tasa más alta de cada plazo, entre todos los bancos. */
export function mejorTasaPorPlazo(bancos: PlazoFijoBanco[], dias: 30 | 60 | 90 | 180 | 365): number | null {
  const tasas = bancos.map((b) => b.porPlazo[dias]).filter((t): t is number => !!t);
  return tasas.length ? Math.max(...tasas) : null;
}

export function preguntasPlazoFijo(bancos: PlazoFijoBanco[]): Pregunta[] {
  const a30 = bancos.filter((b) => b.porPlazo[30]).sort((a, b) => b.porPlazo[30]! - a.porPlazo[30]!);
  const p: Pregunta[] = [];
  const primero = a30[0];
  const ultimo = a30.at(-1);
  if (primero && ultimo && a30.length > 2) {
    const tna = primero.porPlazo[30]!;
    const empatados = a30.filter((b) => b.porPlazo[30] === tna);
    p.push({
      pregunta: "¿Qué banco paga más por un plazo fijo hoy?",
      respuesta:
        empatados.length > 1
          ? `A 30 días, ${enumerar(empatados.map((b) => b.banco))}: ${porcentaje(tna, 2)} TNA.`
          : `A 30 días, ${primero.banco}: ${porcentaje(tna, 2)} TNA${primero.tnaNoClientes ? "" : ", solo para clientes"}. Le sigue ${a30[1]!.banco}, con ${porcentaje(a30[1]!.porPlazo[30]!, 2)}.`,
    });
    const gana = (t: number) => pesos(interesPlazoFijo(MILLON, t, 30).toNumber(), 0);
    p.push({
      pregunta: "¿Cuánto da un plazo fijo de $ 1.000.000 a 30 días?",
      respuesta: `Entre ${gana(ultimo.porPlazo[30]!)} y ${gana(tna)} de intereses, según el banco. Es la misma plata, el mismo plazo y la misma garantía: la diferencia es solo la tasa.`,
    });
  }
  const plazos = ([30, 90, 180, 365] as const).flatMap((dias) => {
    const t = mejorTasaPorPlazo(bancos, dias);
    return t ? [`${porcentaje(t, 2)} a ${dias} días`] : [];
  });
  if (plazos.length > 2) p.push({ pregunta: "¿Pagan más si lo dejo más tiempo?", respuesta: `La mejor tasa de hoy para cada plazo es ${enumerar(plazos)}. Son TNA: a plazos largos, los intereses se cobran recién al final y no se reinvierten en el medio.` });
  p.push({
    pregunta: "¿Puedo sacar la plata antes?",
    respuesta: `No. El plazo fijo común se cobra el día que vence y el mínimo es de ${PLAZO_MINIMO} días. El que se puede cortar antes es el precancelable, que es otro producto.`,
  });
  p.push({ pregunta: "¿Está garantizado?", respuesta: GARANTIA });
  const sinSerCliente = bancos.filter((b) => b.tnaNoClientes).length;
  if (sinSerCliente) p.push({ pregunta: "¿Tengo que ser cliente del banco?", respuesta: `No siempre: ${sinSerCliente} de los ${bancos.length} bancos de la lista lo ofrecen por internet a quien no es cliente. En la tabla está la tasa de cada uno.` });
  return p;
}

export function preguntasCalculadoraPlazoFijo(tna: number, banco: string): Pregunta[] {
  const interes = interesPlazoFijo(100_000, tna, 30);
  return [
    {
      pregunta: "¿Cómo se calculan los intereses?",
      respuesta: `Se multiplica el monto por la TNA, por los días, y se divide por 365. Con $ 100.000 a 30 días y la mejor tasa de hoy, ${porcentaje(tna, 2)} (${banco}): 100.000 × ${numero(d(tna).toNumber(), 4)} × 30 ÷ 365 = ${pesos(interes.toNumber(), 2)}.`,
    },
    {
      pregunta: "¿TNA y TEA son lo mismo?",
      respuesta: `No. La TNA es la que publican los bancos y sirve para hacer la cuenta. La TEA es lo que ganarías en un año si renovaras todos los meses con los intereses adentro: ${porcentaje(tna, 2)} TNA a 30 días son ${porcentaje(teaDesdeTna(tna, 30).toNumber(), 2)} TEA.`,
    },
    { pregunta: "¿Cuál es el plazo mínimo?", respuesta: `${PLAZO_MINIMO} días, en pesos y en dólares. En los que se ajustan por inflación (UVA), ${PLAZO_MINIMO_UVA}.` },
    { pregunta: "¿Está garantizado?", respuesta: GARANTIA },
  ];
}

export function preguntasLecaps(letras: Lecap[], bancos: PlazoFijoBanco[]): Pregunta[] {
  const enCurva = letras.filter((l) => l.enCurva).sort((a, b) => a.dias - b.dias);
  const p: Pregunta[] = [
    {
      pregunta: "¿Qué es una LECAP?",
      respuesta: "Una letra del Tesoro nacional en pesos, a tasa fija. La comprás hoy a un precio y el día que vence cobrás, todo junto, un monto que ya sabés. Las BONCAP funcionan igual, pero se emiten a más de un año.",
    },
  ];
  const corta = enCurva[0];
  const larga = enCurva.at(-1);
  if (corta && larga && corta !== larga) {
    const cobra = (l: Lecap) => `con la ${l.ticker} cobrás ${pesos(d(MILLON).mul(d(1).plus(l.directo)).toNumber(), 0)} en ${l.dias} días`;
    p.push({ pregunta: "¿Cuánto gano con $ 1.000.000?", respuesta: `Al precio de hoy, ${cobra(corta)}; ${cobra(larga)}. Falta restar la comisión del broker.` });
  }
  const pf = mejorTasaPorPlazo(bancos, 30);
  const cercana = enCurva.reduce<Lecap | null>((m, l) => (!m || Math.abs(l.dias - 30) < Math.abs(m.dias - 30) ? l : m), null);
  if (pf && cercana) {
    const tea = teaDesdeTna(pf, 30).toNumber();
    p.push({
      pregunta: "¿Rinde más que un plazo fijo?",
      respuesta: `Hoy la ${cercana.ticker}, que vence en ${cercana.dias} días, rinde ${porcentaje(cercana.tea, 1)} TEA, y el mejor plazo fijo a 30 días, ${porcentaje(tea, 1)}. La letra la paga el Tesoro y no tiene la garantía de los depósitos; el plazo fijo, sí.`,
    });
  }
  p.push({ pregunta: "¿La puedo vender antes de que venza?", respuesta: "Sí, en el mercado, al precio de ese momento. Puede ser más o menos de lo que calculaste: la tasa queda asegurada solo si la tenés hasta el final." });
  return p;
}

/** Las tres que más se buscan. El orden es alfabético: no depende de nada más. */
const CONOCIDAS = [
  { id: "mercadopago", nombre: "Mercado Pago" },
  { id: "naranjax", nombre: "Naranja X" },
  { id: "uala", nombre: "Ualá" },
];

export function preguntasBilleteras(opciones: OpcionPesos[]): Pregunta[] {
  const p: Pregunta[] = [];
  const tasas = CONOCIDAS.flatMap(({ id, nombre }) => {
    // La plata a la vista: los frascos y otros plazos no cuentan.
    const suyas = opciones.filter((o) => o.proveedorId === id && o.liquidez === "inmediata").sort((a, b) => b.tna - a.tna);
    const o = suyas[0];
    return o ? [`${nombre}, ${porcentaje(o.tna, 1)} ${o.tope ? `hasta ${pesosCompacto(o.tope)}` : "sin tope"}`] : [];
  });
  if (tasas.length > 1) p.push({ pregunta: `¿Cuánto pagan hoy ${enumerar(CONOCIDAS.map((c) => c.nombre))}?`, respuesta: `${tasas.join("; ")}. Son TNA; en la lista están las demás, de mayor a menor.` });
  const conTope = opciones.filter((o) => o.tope && o.tope < 2 * MILLON && o.liquidez === "inmediata").sort((a, b) => b.tna - a.tna)[0];
  if (conTope?.tope) {
    const tea = teaEfectivaConTope(2 * MILLON, conTope.tea, conTope.tope).toNumber();
    p.push({
      pregunta: "¿Qué pasa si tengo más plata que el tope?",
      respuesta: `Lo que pasa del tope no rinde esa tasa. ${conTope.nombre} paga ${porcentaje(conTope.tea, 1)} TEA hasta ${pesosCompacto(conTope.tope)}: si dejás $ 2.000.000 y el resto no rinde nada, en promedio te queda ${porcentaje(tea, 1)}.`,
    });
  }
  p.push({
    pregunta: "¿Es lo mismo una cuenta remunerada que un fondo?",
    respuesta: "No. En la cuenta remunerada, la tasa la fija la empresa, que la puede cambiar. Las apps que pagan con un fondo money market invierten tu plata y te dan lo que rinda cada día: la tasa que ves es la de los últimos días, no una promesa.",
  });
  p.push({ pregunta: "¿Mi plata está garantizada?", respuesta: `En un banco, sí: hasta ${pesos(GARANTIA_DEPOSITOS, 0)} por persona, con el seguro de garantía de los depósitos (SEDESA). Un fondo money market no tiene esa garantía.` });
  return p;
}
