import { d } from "@/lib/calculos/decimal";
import type { Clave, ResumenBalances, Valuacion } from "@/lib/calculos/balances";
import { delta, dolares, etiquetaEjercicio, fechaCorta, numero, pesosCompacto, porcentaje, simboloMoneda } from "@/lib/format";

/**
 * Los balances de una empresa como los lee Rindecito: las mismas cifras y etiquetas que la sección "Balances y
 * resultados" de la ficha (/activo/TICKER), ya formateadas, sin calcular nada nuevo. Lo que no tiene dato no va, así la
 * respuesta de la herramienta pesa poco.
 */

type Valor = string | null | undefined;
type Bloque = { [clave: string]: Valor | Bloque };

function sinVacios(b: Bloque): Bloque | null {
  const salida: Bloque = {};
  for (const [k, v] of Object.entries(b)) {
    const limpio = v !== null && typeof v === "object" ? sinVacios(v) : v;
    if (limpio !== null && limpio !== undefined) salida[k] = limpio;
  }
  return Object.keys(salida).length > 0 ? salida : null;
}

export function balancesParaRindecito(b: ResumenBalances, ticker: string, valuacion: { v: Valuacion; precioUsd: number } | null): Bloque {
  const sim = simboloMoneda(b.moneda);
  const m = (x: number | null | undefined) => (x == null ? null : pesosCompacto(x, sim));
  const pct = (x: number | null) => (x === null ? null : porcentaje(x, 1));
  const dlt = (x: number | null) => (x === null ? null : delta(x, 1));
  const veces = (x: number | null, dec = 1) => (x === null ? null : `${numero(x, dec)} veces`);
  const ind = b.indicadores;
  const sinVentas = b.financiera; // bancos y financieras: no informan "ingresos" como el resto

  const anual = b.anual;
  const ka = anual.periodos.length - 1;
  const deAnual = (c: Clave) => anual.valores[c][ka] ?? null;
  const ejercicio = etiquetaEjercicio(anual.periodos[ka]!.fin);
  const doce = b.ultimos12.fuente === "trimestres" ? `últimos 12 meses hasta el ${fechaCorta(b.ultimos12.hasta, true)}` : `ejercicio ${ejercicio}`;
  const u = b.ultimos12.valores;

  const t = b.trimestral;
  const kt = t ? t.periodos.length - 1 : -1;
  const deTrimestre = (c: Clave) => (t ? (t.valores[c][kt] ?? null) : null);
  const bpaTrimestre = deTrimestre("bpa");

  const bal = b.balance?.valores;
  const caja = bal && (bal.caja != null || bal.inversionesCortoPlazo != null) ? d(bal.caja ?? 0).plus(bal.inversionesCortoPlazo ?? 0).toNumber() : null;
  const dpa = deAnual("dividendoPorAccion");
  const v = valuacion?.v;

  const bloque: Bloque = {
    empresa: b.empresa,
    fuente: b.fuente === "sec" ? `SEC (formulario ${b.ultimo.formulario})` : "CNV",
    ultimo_balance: `${b.ultimo.fin !== anual.periodos[ka]!.fin ? "trimestre" : "ejercicio"} al ${fechaCorta(b.ultimo.fin, true)}, presentado el ${fechaCorta(b.ultimo.presentado, true)}`,
    moneda:
      b.fuente === "cnv"
        ? "En dólares: cada balance en pesos, pasado al dólar oficial mayorista del día de cierre."
        : b.moneda === "USD"
          ? "En dólares, como la empresa los presenta ante la SEC."
          : b.moneda === "ARS"
            ? `En pesos${b.ajustadoPorInflacion ? ", ajustados por inflación a la fecha de cada balance" : ""}.`
            : `En la moneda del balance (${b.moneda}).`,
    unidades: "M = millones; MM = miles de millones; B = billones (millones de millones).",
    aviso: b.desactualizado ? "Es un balance viejo: el último que la empresa cargó con sus números en formato de datos." : null,
    tipo_de_empresa: sinVentas ? "Banco o financiera: no informa ingresos como el resto de las empresas." : null,
    ultimo_trimestre: t
      ? {
          cierre: fechaCorta(t.periodos[kt]!.fin, true),
          ingresos: sinVentas ? null : m(deTrimestre("ingresos")),
          ganancia_bruta: sinVentas ? null : m(deTrimestre("gananciaBruta")),
          ganancia_operativa: m(deTrimestre("gananciaOperativa")),
          ganancia_neta: m(deTrimestre("gananciaNeta")),
          ganancia_por_accion: bpaTrimestre === null ? null : `${sim} ${numero(bpaTrimestre, 2)}`,
          ingresos_contra_el_mismo_trimestre_del_anio_anterior: sinVentas ? null : dlt(ind.ingresosInteranual),
          ganancia_contra_el_mismo_trimestre_del_anio_anterior: dlt(ind.gananciaInteranual),
        }
      : null,
    ultimos_12_meses:
      b.ultimos12.fuente === "trimestres"
        ? {
            hasta: fechaCorta(b.ultimos12.hasta, true),
            ingresos: sinVentas ? null : m(u.ingresos),
            ganancia_neta: m(u.gananciaNeta),
            ebitda: sinVentas ? null : m(u.ebitda),
            flujo_de_caja_libre: sinVentas ? null : m(u.flujoLibre),
          }
        : null,
    ultimo_ejercicio: {
      ejercicio,
      cierre: fechaCorta(anual.periodos[ka]!.fin, true),
      ingresos: sinVentas ? null : m(deAnual("ingresos")),
      ganancia_neta: m(deAnual("gananciaNeta")),
      flujo_de_caja_libre: sinVentas ? null : m(deAnual("flujoLibre")),
      ingresos_contra_el_ejercicio_anterior: sinVentas ? null : dlt(ind.crecimientoIngresos),
      ganancia_contra_el_ejercicio_anterior: dlt(ind.crecimientoGanancia),
    },
    rentabilidad: {
      periodo: doce,
      margen_bruto: pct(ind.margenBruto),
      margen_operativo: pct(ind.margenOperativo),
      margen_neto: pct(ind.margenNeto),
      roe: pct(ind.roe),
      roa: pct(ind.roa),
    },
    salud_financiera: b.balance
      ? {
          al: fechaCorta(b.balance.fecha, true),
          caja_e_inversiones_de_corto_plazo: m(caja),
          deuda_financiera: m(bal?.deudaTotal),
          deuda_neta: ind.deudaNeta === null ? null : ind.deudaNeta < 0 ? `${m(-ind.deudaNeta)} a favor (tiene más caja que deuda)` : m(ind.deudaNeta),
          deuda_neta_sobre_ebitda: ind.deudaNeta !== null && ind.deudaNeta > 0 ? veces(ind.deudaNetaEbitda) : null,
          liquidez_corriente: veces(ind.liquidezCorriente, 2),
          pasivos_sobre_patrimonio: veces(ind.pasivosPatrimonio, 2),
          cobertura_de_intereses: veces(ind.coberturaIntereses),
        }
      : null,
    accionistas: {
      ganancia_por_accion_12_meses: ind.bpa12m === null ? null : `${sim} ${numero(ind.bpa12m, 2)}`,
      dividendo_por_accion: dpa === null ? null : `${sim} ${numero(dpa, 2)} en el ejercicio ${ejercicio}`,
      payout: pct(ind.payout),
      recompra_de_acciones: u.recompras != null ? `${m(u.recompras)} (${doce})` : null,
    },
    valuacion:
      v && valuacion
        ? {
            precio_usado:
              b.fuente === "cnv" ? `el de hoy en BYMA pasado a dólares al mayorista: ${dolares(valuacion.precioUsd, 2)} por acción` : `el de hoy de una acción en EE.UU.: ${dolares(valuacion.precioUsd, 2)}`,
            capitalizacion: pesosCompacto(v.capitalizacion, "US$"),
            per: veces(v.per),
            precio_sobre_ventas: veces(v.precioVentas),
            precio_sobre_valor_libro: veces(v.precioValorLibro),
            valor_de_empresa_sobre_ebitda: veces(v.evEbitda),
            rendimiento_del_dividendo: v.rendimientoDividendo === null ? null : porcentaje(v.rendimientoDividendo, 2),
          }
        : null,
    pagina: `/activo/${ticker}`,
  };
  return sinVacios(bloque) ?? {};
}
