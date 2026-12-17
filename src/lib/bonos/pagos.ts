import { BONOS_USD, type BonoEstatico } from "@data/ar/bonos-usd";
import type { Pregunta } from "@/lib/activos/preguntas";
import { cobroDeNominales, cronograma, d, sumarHabiles } from "@/lib/calculos";
import { diaYMes, dolares, enumerar, numero, porcentaje } from "@/lib/format";

/** Los próximos pagos de los bonos en dólares del canje 2020. Salen del cronograma: no dependen de ninguna fuente externa. */

export type FechaDePago = {
  /** La del contrato: 9 de enero o 9 de julio. */
  fecha: string;
  /** El día en que se cobra: la misma o, si no es hábil, el primer hábil que sigue. */
  cobro: string;
};

export type GrupoDePago = {
  vencimiento: string;
  /** Los que vencen el mismo día pagan lo mismo: el Bonar y el Global. */
  bonos: { ticker: string; ley: BonoEstatico["ley"] }[];
  /** Por cada 100 nominales originales, en el orden de las fechas. null si para esa fecha ya terminó de pagar. */
  pagos: ({ interes: number; capital: number } | null)[];
  /** Cuánto capital falta devolver hoy, de cada 100. */
  residual: number;
  /** La próxima cuota de capital y cuántas quedan. */
  proximaCuota: string | null;
  cuotas: number;
};

/** Las próximas fechas en las que paga algún bono. La de hoy, o la que se corrió a un hábil que todavía no llegó, cuenta. */
export function fechasDePago(hoy: string, feriados: ReadonlySet<string>, cantidad = 2): FechaDePago[] {
  const todas = [...new Set(BONOS_USD.flatMap((b) => b.pagos))].sort();
  return todas
    .map((fecha) => ({ fecha, cobro: sumarHabiles(fecha, 0, feriados) }))
    .filter((f) => f.cobro >= hoy)
    .slice(0, cantidad);
}

export function gruposDePago(fechas: readonly FechaDePago[]): GrupoDePago[] {
  const desde = fechas[0]?.fecha;
  if (!desde) return [];
  return [...new Set(BONOS_USD.map((b) => b.vencimiento))]
    .sort()
    .flatMap((vencimiento) => {
      const bonos = BONOS_USD.filter((b) => b.vencimiento === vencimiento);
      const flujos = cronograma(bonos[0]!);
      const pagos = fechas.map(({ fecha }) => {
        const f = flujos.find((x) => x.fecha === fecha);
        return f ? { interes: f.cupon.toNumber(), capital: f.amortizacion.toNumber() } : null;
      });
      if (!pagos[0]) return [];
      const cuotas = flujos.filter((f) => f.fecha >= desde && f.amortizacion.gt(0));
      return [
        {
          vencimiento,
          bonos: bonos.map(({ ticker, ley }) => ({ ticker, ley })),
          pagos,
          residual: flujos.find((f) => f.fecha === desde)!.residualAntes.toNumber(),
          proximaCuota: cuotas[0]?.fecha ?? null,
          cuotas: cuotas.length,
        },
      ];
    });
}

/** Lo que se busca sobre los pagos, con los números del próximo. */
export function preguntasPagos(proximo: FechaDePago, grupos: GrupoDePago[]): Pregunta[] {
  const p: Pregunta[] = [];
  const al30 = grupos.find((g) => g.bonos.some((b) => b.ticker === "AL30"));
  const pago = al30?.pagos[0];
  if (al30 && pago) {
    const mil = cobroDeNominales({ fecha: proximo.fecha, cupon: pago.interes, amortizacion: pago.capital }, 1000);
    p.push({
      pregunta: `¿Cuánto paga el AL30 el ${diaYMes(proximo.fecha)}?`,
      respuesta: `${dolares(pago.interes + pago.capital, 2)} cada 100 nominales: ${numero(pago.interes, 2)} de interés y ${numero(pago.capital, 2)} de capital. Con 1.000 nominales cobrás ${dolares(mil.total.toNumber(), 2)}. El GD30 paga lo mismo.`,
    });
    p.push({
      pregunta: "¿Por qué el interés es tan chico?",
      // El cupón es la mitad de la tasa anual sobre el capital pendiente.
      respuesta: `Porque la tasa es baja, ${porcentaje(d(pago.interes).mul(2).div(al30.residual).toNumber(), 2)} anual, y corre solo sobre el capital que falta devolver. El AL30 ya devolvió ${numero(100 - al30.residual, 0)} de cada 100: quedan ${numero(al30.residual, 0)}.`,
    });
  }
  p.push(
    {
      pregunta: "¿Qué son los nominales?",
      respuesta: "La cantidad de bono que tenés: es el número que figura en tu broker. Los pagos se calculan sobre esa cantidad, aunque el bono ya haya devuelto una parte del capital.",
    },
    {
      pregunta: "¿Qué pasa si la fecha cae fin de semana o feriado?",
      respuesta: "Se cobra el primer día hábil que sigue. Los montos son los de las condiciones de emisión: no les sumamos intereses por esos días de espera.",
    },
  );
  const sinCuota = grupos.filter((g) => g.pagos[0]!.capital === 0 && g.proximaCuota);
  if (sinCuota.length)
    p.push({
      pregunta: "¿Cuáles pagan solo intereses por ahora?",
      respuesta: `${enumerar(sinCuota.map((g) => `${enumerar(g.bonos.map((b) => b.ticker))} (devuelven capital desde ${diaYMes(g.proximaCuota!, true)})`))}.`,
    });
  p.push({ pregunta: "¿El AL30 y el GD30 pagan distinto?", respuesta: "No: mismas fechas y mismos montos. Cambia la ley que los rige, la argentina en los AL y AE y la de Nueva York en los GD, y por eso cotizan a precios distintos." });
  return p;
}
