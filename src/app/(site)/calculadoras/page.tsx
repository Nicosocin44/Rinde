import type { Metadata } from "next";
import { Grupo, MiniArea, MiniRanking, Pieza } from "@/components/modules/calculadoras/portada";
import { SourceNote } from "@/components/ui/frescura";
import { CifraPorcentaje } from "@/components/ui/cifra";
import {
  activosDisponibles,
  COMPUESTO_ARS,
  cuentaCompuesto,
  cuentaInflacion,
  cuentaJubilacion,
  cuentaPlazoFijo,
  cuentaQueHubiera,
  cuentaTasas,
  enFrase,
  enPorcentaje,
  fechaInicialInflacion,
  INFLACION,
  inflacionEsperada,
  JUBILACION,
  PLAZO_FIJO,
  QUE_HUBIERA,
  TASA,
} from "@/lib/calculadoras/cuentas";
import { gananciaConTope, hoyAR } from "@/lib/calculos";
import { obtenerCotizaciones, obtenerMacro, obtenerPesos, obtenerQueHubiera } from "@/lib/data";
import { ACTIVOS_QH } from "@/lib/data/servicios/que-hubiera";
import { FUENTES } from "@/lib/data/types";
import { dolares, mesLargo, pesos, porcentaje } from "@/lib/format";
import { mejoresDelDia } from "@/lib/rankings/pesos";
import { mejoresPorTipo, SIMULADOR } from "@/lib/simulador";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Calculadoras financieras",
  description: "Metas de ahorro, interés compuesto, jubilación, ¿qué hubiera pasado?, plazo fijo, conversor de tasas e inflación.",
};

/** La meta de ejemplo: en dólares y sin rendimiento, así la cuenta se hace de memoria. */
const META = { monto: 800, meses: 8 } as const;

/**
 * Tres grupos de a tres (punto 30). Cada calculadora muestra su respuesta de hoy, con la misma cuenta con la que abre.
 * Pesos a dólares y el Simulador viven en Dólar y en Pesos: acá son solo links.
 */
export default async function Calculadoras() {
  const [p, m, c, q] = await Promise.all([obtenerPesos(), obtenerMacro(), obtenerCotizaciones(), obtenerQueHubiera()]);

  const tea = p.ok ? (mejoresDelDia(p.data.opciones).liquida?.tea ?? null) : null;
  const compuesto = tea !== null ? cuentaCompuesto({ ...COMPUESTO_ARS, tea: enPorcentaje(tea), inflacion: 0 }) : null;

  const tna = p.ok ? (p.data.plazosFijos[0]?.porPlazo[30] ?? null) : null;
  const plazoFijo = tna !== null ? cuentaPlazoFijo({ ...PLAZO_FIJO, tna: enPorcentaje(tna, 2), inflacionMensual: inflacionEsperada(m.ok ? m.data.rem?.mensual : null) }) : null;

  const mejores = p.ok ? mejoresPorTipo(p.data.opciones, SIMULADOR.dias) : [];
  const simulador = mejores.length ? Math.max(...mejores.map(({ o }) => gananciaConTope(SIMULADOR.monto, o.tea, SIMULADOR.dias, o.tope).toNumber())) : null;

  const activos = ACTIVOS_QH.map((a) => ({ ticker: a.ticker, nombre: a.nombre }));
  const hubiera = q.ok ? cuentaQueHubiera(q.data, QUE_HUBIERA.monto, QUE_HUBIERA.periodo, activosDisponibles(q.data, activos)[0] ?? null, hoyAR()).escenarios : [];

  const serie = m.ok ? m.data.inflacionMensual : [];
  const desde = serie.length ? fechaInicialInflacion(serie) : null;
  const inflacion = desde ? cuentaInflacion(serie, INFLACION.monto, desde.anio, desde.mes) : null;

  const oficial = c.ok ? (c.data.find((x) => x.id === "oficial")?.venta ?? null) : null;

  return (
    <div className="flex flex-col gap-12 lg:gap-16">
      <Grupo titulo="Para ahorrar" id="grupo-ahorrar">
        <Pieza
          href="/calculadoras/interes-compuesto"
          titulo="Interés compuesto"
          pregunta="¿Cuánto junto si ahorro todos los meses?"
          ejemplo={compuesto ? `Con ${pesos(COMPUESTO_ARS.capital)} y ${pesos(COMPUESTO_ARS.aporte)} por mes, al ${porcentaje(tea!, 1)}, en ${COMPUESTO_ARS.anios} años tenés` : `${pesos(COMPUESTO_ARS.aporte)} por mes durante ${COMPUESTO_ARS.anios} años`}
          cifra={compuesto?.final ?? null}
          tema="lila"
          grande
          className="lg:col-span-7 lg:row-span-2"
        >
          {compuesto && <MiniArea serie={compuesto.serie} />}
        </Pieza>
        <Pieza
          href="/calculadoras/metas"
          titulo="Metas de ahorro"
          pregunta="¿Cuánto pongo por mes para llegar a mi meta?"
          ejemplo={`Un viaje de ${dolares(META.monto, 0)} en ${META.meses} meses: ponés por mes`}
          cifra={META.monto / META.meses}
          moneda="USD"
          indice={1}
          className="lg:col-span-5"
        />
        <Pieza
          href="/calculadoras/jubilacion"
          titulo="Jubilación"
          pregunta="¿Cuánto tengo que ahorrar para jubilarme?"
          ejemplo={`Para tener ${dolares(JUBILACION.gastoMensual, 0)} por mes en ${JUBILACION.anios} años: ponés por mes`}
          cifra={cuentaJubilacion(JUBILACION).aporte}
          moneda="USD"
          indice={2}
          className="lg:col-span-5"
        />
      </Grupo>

      <Grupo titulo="Para invertir" id="grupo-invertir">
        <Pieza
          href="/calculadoras/que-hubiera-pasado"
          titulo="¿Qué hubiera pasado?"
          pregunta="Si hace un año ponía mi plata en algo, ¿cuánto tendría hoy?"
          ejemplo={hubiera[0] ? `${pesos(QUE_HUBIERA.monto)} de hace un año, en ${enFrase(hubiera[0])}, hoy son` : `${pesos(QUE_HUBIERA.monto)} en dólares, plazo fijo, una acción o bitcoin`}
          cifra={hubiera[0]?.valor ?? null}
          tema="sol"
          grande
          className="lg:order-2 lg:col-span-7 lg:row-span-2"
        >
          {hubiera.length > 1 && <MiniRanking escenarios={hubiera} />}
        </Pieza>
        <Pieza
          href="/calculadoras/plazo-fijo"
          titulo="Plazo fijo"
          pregunta="¿Cuánto cobro y le gano a la inflación?"
          ejemplo={plazoFijo ? `${pesos(PLAZO_FIJO.monto)} a ${PLAZO_FIJO.dias} días, al ${porcentaje(tna!, 2)}` : `${pesos(PLAZO_FIJO.monto)} a ${PLAZO_FIJO.dias} días`}
          cifra={plazoFijo?.cobra ?? null}
          indice={1}
          className="lg:order-1 lg:col-span-5"
        />
        <Pieza
          href="/pesos/simulador"
          titulo="Simulador de inversiones"
          pregunta="Billetera, plazo fijo, fondo o LECAP: cuánto deja cada una."
          ejemplo={simulador !== null ? `Lo máximo que ganás con ${pesos(SIMULADOR.monto)} a ${SIMULADOR.dias} días` : `${pesos(SIMULADOR.monto)} a ${SIMULADOR.dias} días`}
          cifra={simulador}
          indice={2}
          className="lg:order-3 lg:col-span-5"
        />
      </Grupo>

      <Grupo titulo="Cuentas rápidas" id="grupo-rapidas">
        <Pieza
          href="/calculadoras/inflacion"
          titulo="Inflación"
          pregunta="¿Cuánto valen hoy mis pesos de antes?"
          ejemplo={desde && inflacion ? `${pesos(INFLACION.monto)} de ${mesLargo(`${desde.anio}-${String(desde.mes).padStart(2, "0")}-01`)} hoy son` : `${pesos(INFLACION.monto)} de hace ${INFLACION.aniosAtras} años`}
          cifra={inflacion?.hoy ?? null}
          tema="coral"
          className="lg:col-span-4"
        />
        <Pieza
          href="/dolar/conversor"
          titulo="Pesos a dólares"
          pregunta="¿Cuántos dólares compro con mis pesos?"
          ejemplo={oficial ? `${pesos(1_000_000)} al dólar oficial son` : `${pesos(1_000_000)} en cada tipo de cambio`}
          cifra={oficial ? 1_000_000 / oficial : null}
          moneda="USD"
          tema="verde"
          indice={1}
          className="lg:col-span-4"
        />
        <Pieza
          href="/calculadoras/tasas"
          titulo="Conversor de tasas"
          pregunta="¿Cuánto es esta TNA en TEA y TEM?"
          ejemplo={`${porcentaje(TASA.valor / 100, 0)} de TNA, cada ${TASA.dias} días, es una TEA de`}
          cifra={<CifraPorcentaje fraccion={cuentaTasas(TASA.valor, TASA.tipo, TASA.dias).tea} decimales={2} className="font-display text-[40px] leading-[0.92] font-extrabold tracking-[-0.03em]" />}
          tema="celeste"
          indice={2}
          className="lg:col-span-4"
        />
      </Grupo>
      <SourceNote fuentes={[FUENTES.argentinadatos, FUENTES.cnv, FUENTES.bcra, FUENTES.dolarapi, FUENTES.data912, FUENTES.binance]} actualizado={p.ok ? p.asOf : null} estado={p.ok ? p.status : "stale"} metodologia="/metodologia" />
    </div>
  );
}
