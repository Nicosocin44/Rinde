"use client";

import { CalendarDays, Check, Plus, RefreshCw, Share, Trash2 } from "lucide-react";
import { Monograma } from "@/components/modules/rindecito/monograma";
import { useTituloCompacto } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { CifraGrande } from "@/components/ui/cifra-grande";
import { CompartirResultado, useCompartir, type Compartible } from "@/components/ui/compartir";
import { MenuOpciones, type OpcionMenu } from "@/components/ui/menu";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Renglon } from "@/components/ui/renglon";
import { compararAlternativas, sumarMeses, type AporteMeta, type EstadoMeta, type Meta } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { dinero, mesAnio, mesLargo, pesosCompacto, porcentaje, simboloMoneda } from "@/lib/format";
import { LIQUIDEZ_OPCION } from "@/components/modules/pesos/etiquetas";
import { lugarCorto, lugarExplicado, type LugarDelPlan } from "@/lib/metas/donde";
import { avanceEnTexto, comoVenis, loQueFalta, type ComoVenis } from "@/lib/metas/estado";
import { TIPOS_INSTRUMENTO } from "@/lib/metas/instrumentos";
import { planDeMeta, type PlanMeta } from "@/lib/metas/plan";
import { useEsDesktop } from "@/lib/use-media";
import { CaminoMeta } from "./camino";
import { Anillo, IconoMeta } from "./piezas";
import { alMep, Plata, respuestaPlata } from "./plata";
import type { DatosDeHoy } from "./tipos";
import { Volver } from "./volver";

export type AccionesMeta = {
  onVolver: () => void;
  onSumar: () => void;
  onPlan: () => void;
  onValores: () => void;
  onNueva: () => void;
  onBorrar: () => void;
  onBorrarMovimiento: (a: AporteMeta) => void;
};

/**
 * Una meta. Arriba la respuesta ("Poné $ X por mes"), cuánto llevás y cuánto falta; después, cómo venís en una frase; y
 * abajo, tres renglones que contestan solos y se abren para ver el detalle. Sin `acciones` es la meta de ejemplo.
 */
export function DetalleMeta({
  meta,
  estado: e,
  lugar,
  datos,
  acciones,
  celebrar = false,
}: {
  meta: Meta;
  estado: EstadoMeta;
  /** De dónde sale la tasa de lo que va a poner. null = todavía no dijo dónde. */
  lugar: LugarDelPlan | null;
  datos: DatosDeHoy;
  acciones?: AccionesMeta;
  celebrar?: boolean;
}) {
  const { hoy, contexto, alternativas } = datos;
  const esDesktop = useEsDesktop();
  const { compartir } = useCompartir();
  const plan = planDeMeta(meta, e, contexto, hoy);
  const venis = comoVenis(meta, e, hoy, plan.hitos);
  const comparadas = meta.moneda === "ARS" && !e.cumplida && e.mesesRestantes > 0 ? compararAlternativas(meta, contexto, hoy, alternativas) : [];
  const pasada = !e.cumplida && meta.fechaObjetivo < hoy;

  // Sin un monto por mes declarado, el plan es el que llega justo: el mes es el de la meta, no el del último aporte.
  const fechaDe = (mes: number) => (mes === plan.llega && meta.aporteMensual === 0 ? meta.fechaObjetivo : sumarMeses(hoy, mes));
  const llegada = plan.llega === null ? null : fechaDe(plan.llega);

  // La imagen muestra el avance, no los montos: la persona elige compartir cuánto le falta, no cuánta plata tiene.
  const imagen: Compartible = {
    titulo: `Mi meta: ${meta.nombre}`,
    cifra: avanceEnTexto(e),
    detalle: e.cumplida ? "Llegué a la meta." : llegada && !pasada ? `Si sigo así, llego en ${mesLargo(llegada)}.` : `La meta es para ${mesLargo(meta.fechaObjetivo)}.`,
    progreso: e.cumplida ? 1 : e.avance,
    color: e.cumplida ? "sol" : "lila",
    nombreArchivo: "mi-meta",
  };

  const opciones: OpcionMenu[] = acciones
    ? [
        ...(e.cumplida ? [] : [{ etiqueta: "Ajustar el plan", icono: <CalendarDays />, onClick: acciones.onPlan }]),
        ...(e.cumplida ? [{ etiqueta: "Sumar plata", icono: <Plus />, onClick: acciones.onSumar }] : []),
        ...(e.tenencias.some((t) => t.instrumento.tea > 0) ? [{ etiqueta: "Actualizar valores", icono: <RefreshCw />, onClick: acciones.onValores }] : []),
        ...(e.saldo > 0 ? [{ etiqueta: "Compartir mi avance", icono: <Share />, onClick: () => void compartir(imagen) }] : []),
        { etiqueta: "Borrar la meta", icono: <Trash2 />, onClick: acciones.onBorrar, peligro: true },
      ]
    : [];

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-x-16 xl:gap-x-24">
      {acciones && (
        <div className="-mt-3 mb-1 flex items-center justify-between lg:col-span-2 lg:mb-4">
          <Volver onVolver={acciones.onVolver} />
          <div className="-mr-3">
            <MenuOpciones etiqueta="Más opciones de esta meta" opciones={opciones} />
          </div>
        </div>
      )}

      <div className="flex flex-col self-start lg:sticky lg:top-24">
        <TarjetaMeta meta={meta} estado={e} lugar={lugar} pasada={pasada} mep={datos.mep} celebrar={celebrar} onLugar={acciones?.onPlan} />

        {acciones && (
          <div className="mt-3 flex gap-2">
            {e.cumplida ? (
              <>
                <CompartirResultado {...imagen} texto="Compartir" variante="primario" tamano="lg" className="min-w-0 flex-1" />
                <Button tamano="lg" onClick={acciones.onNueva} className="min-w-0 flex-1">
                  Otra meta
                </Button>
              </>
            ) : pasada ? (
              <>
                <Button variante="sol" tamano="lg" onClick={acciones.onPlan} className="min-w-0 flex-1">
                  Elegir fecha
                </Button>
                <Button tamano="lg" onClick={acciones.onSumar} className="min-w-0 flex-1">
                  Sumar plata
                </Button>
              </>
            ) : (
              <>
                <Button variante="sol" tamano="lg" onClick={acciones.onSumar} className="min-w-0 flex-1">
                  Sumar plata
                </Button>
                {venis.moverFecha && (
                  <Button tamano="lg" onClick={acciones.onPlan} className="min-w-0 flex-1">
                    Mover fecha
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        <DiceRindecito venis={venis} />
      </div>

      <div className="mt-8 border-t border-border lg:mt-0">
        <Renglon titulo="Dónde está tu plata" respuesta={respuestaPlata(e, meta.moneda)} abiertoInicial>
          <Plata meta={meta} estado={e} datos={datos} onBorrarMovimiento={acciones?.onBorrarMovimiento} onValores={acciones?.onValores} />
        </Renglon>
        {plan.camino.length > 1 && (plan.aporte > 0 || e.saldo > 0) && !pasada && (
          <Renglon key={esDesktop ? "compu" : "celular"} titulo="Mes a mes" respuesta={llegada ? `Llegás en ${mesAnio(llegada)}` : "Todavía no alcanza"} abiertoInicial={esDesktop}>
            <MesAMes meta={meta} estado={e} lugar={lugar} datos={datos} plan={plan} fechaDe={fechaDe} llegada={llegada} />
          </Renglon>
        )}
        {comparadas.length > 1 && (
          <Renglon titulo="Dónde rinde más" respuesta={`Hasta ${porcentaje(comparadas[0]!.alternativa.tea, 1)} al año`}>
            <p className="max-w-xl text-bajada-chica">Lo que tendrías que poner por mes si lo nuevo va a la mejor opción de cada tipo, con las tasas de hoy.</p>
            <ul className="mt-3 flex flex-col">
              {comparadas.map((c) => {
                const alt = alternativas.find((a) => a.id === c.alternativa.id);
                return (
                  <li key={c.alternativa.id} className="flex items-start justify-between gap-4 border-b border-border py-3.5 last:border-0">
                    <div className="min-w-0">
                      <p className="font-medium text-pretty break-words">{c.alternativa.nombre}</p>
                      <p className="text-chico text-text-2">
                        {TIPOS_INSTRUMENTO[c.alternativa.tipo] ?? c.alternativa.tipo}
                        {alt && <> · {LIQUIDEZ_OPCION[alt.liquidez]}</>}
                        {alt?.tope ? <> · esa tasa, hasta {dinero(alt.tope, "ARS", 0)}</> : null}
                      </p>
                    </div>
                    <div className="tabular shrink-0 text-right">
                      <p className="font-medium">{porcentaje(c.alternativa.tea, 1)}</p>
                      <p className="text-chico text-text-2">{dinero(c.aporteNecesario, meta.moneda, 0)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 max-w-xl text-bajada-chica">Ordenado solo por tasa. Los plazos fijos y las letras dejan la plata quieta hasta que vencen. Es una comparación, no una recomendación.</p>
          </Renglon>
        )}
      </div>
    </div>
  );
}

/** La tarjeta de la meta: pizarra mientras juntás, sol cuando llegás (al festejar, el sol crece desde el medio sobre un verde claro). Es la que se comparte. */
function TarjetaMeta({
  meta,
  estado: e,
  lugar,
  pasada,
  mep,
  celebrar,
  onLugar,
}: {
  meta: Meta;
  estado: EstadoMeta;
  lugar: LugarDelPlan | null;
  pasada: boolean;
  mep: number | null;
  celebrar: boolean;
  /** Elegir o cambiar dónde pone la plata. Sin esto es la meta de ejemplo. */
  onLugar?: () => void;
}) {
  const ejemplo = !onLugar;
  const ref = useTituloCompacto<HTMLHeadingElement>(ejemplo ? "" : meta.nombre);
  const Titulo = ejemplo ? "h3" : "h1";
  const $ = (x: number) => dinero(x, meta.moneda, 0);
  const falta = loQueFalta(e);
  // Con la fecha encima no hay un "por mes": la cifra es lo que falta.
  const porMes = !pasada && e.mesesRestantes > 0;
  const cifra = porMes ? e.aporteNecesario : falta;
  const equivale = meta.moneda === "USD" ? alMep(cifra, "USD", mep) : null;
  return (
    <section
      aria-label={meta.nombre}
      style={ejemplo ? undefined : { viewTransitionName: "meta-abierta" }}
      className={cn("relative isolate flex flex-col overflow-hidden rounded-(--radius-panel) p-5 sm:p-7", !e.cumplida ? "pizarra bg-bg" : celebrar ? "sobre-color bg-verde" : "sobre-color bg-sol")}
    >
      {e.cumplida && celebrar && <span aria-hidden className="inunda-sol absolute top-1/2 left-1/2 -z-10 -mt-[640px] -ml-[640px] size-[1280px] rounded-full bg-sol" />}
      <div className="flex items-start justify-between gap-4">
        <Titulo ref={ref} tabIndex={ejemplo ? undefined : -1} className="text-h3 min-w-0 text-balance break-words outline-none">
          {meta.nombre}
        </Titulo>
        <IconoMeta nombre={meta.nombre} className="size-7" />
      </div>
      {e.cumplida ? (
        <p className="mt-4 text-h1 lg:text-[64px]">Llegaste.</p>
      ) : (
        <div className="mt-4">
          <p className="text-chico font-medium">
            {porMes ? "Poné por mes" : "Te faltan"}
            {equivale && <> · unos {equivale} al MEP</>}
          </p>
          <CifraGrande valor={cifra} moneda={meta.moneda} mejorSiBaja className="mt-1.5" />
          <p className="mt-2.5 text-chico font-medium">
            {porMes ? (cifra > 0 ? "y llegás en " : "y llegás igual en ") : pasada ? "tu fecha era " : "para "}
            {mesLargo(meta.fechaObjetivo)}
          </p>
          {/* Con qué se hizo la cuenta, al lado del número: de acá se cambia. */}
          {porMes &&
            (onLugar ? (
              <button type="button" onClick={onLugar} className="-mb-2 flex min-h-11 items-center gap-1.5 text-left text-chico">
                <span>{lugarCorto(lugar)}.</span>
                <span className="font-semibold underline underline-offset-4">{lugar ? "Cambiar" : "Elegí dónde la ponés"}</span>
              </button>
            ) : (
              <p className="mt-1 text-chico">{lugarCorto(lugar)}.</p>
            ))}
        </div>
      )}
      <Anillo estado={e} moneda={meta.moneda} className="mx-auto mt-4 w-full max-w-[216px] sm:max-w-[240px]" />
      <dl className="mt-3 flex justify-between gap-4">
        <Dato etiqueta="Llevás" texto={$(e.saldo)} valor={e.saldo} />
        {e.cumplida
          ? Math.round(e.ganancia) > 0 && <Dato etiqueta="Ganaste invirtiendo" texto={`+${$(e.ganancia)}`} valor={e.ganancia} derecha />
          : porMes
            ? <Dato etiqueta="Te faltan" texto={$(falta)} valor={-falta} derecha />
            : <Dato etiqueta="Pusiste" texto={$(e.aportado)} valor={e.aportado} derecha />}
      </dl>
    </section>
  );
}

function Dato({ etiqueta, texto, valor, derecha = false }: { etiqueta: string; texto: string; valor: number; derecha?: boolean }) {
  return (
    <div className={cn("min-w-0", derecha && "text-right")}>
      <dt className="text-chico">{etiqueta}</dt>
      <dd className="text-[17px] leading-6 font-semibold">
        <NumberTicker texto={texto} valor={valor} />
      </dd>
    </div>
  );
}

/** Cómo venís, en palabras. Son textos fijos según el estado de la meta: no usa inteligencia artificial y lo ven todos. */
function DiceRindecito({ venis }: { venis: ComoVenis }) {
  return (
    <div className="mt-5 flex items-start gap-3">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-inverse text-on-inverse">
        <Monograma className="-mt-0.5 text-[21px]" />
      </span>
      <div className="min-w-0 rounded-(--radius-card) rounded-tl-[6px] bg-surface-2 px-4 py-3 text-bajada-chica">
        <p className="font-bold">{venis.titulo}</p>
        <p>{venis.detalle}</p>
        {venis.aviso && <p className="mt-2">{venis.aviso}</p>}
      </div>
    </div>
  );
}

const NOMBRE_HITO = ["25 %", "50 %", "75 %", "Meta"];

function MesAMes({
  meta,
  estado: e,
  lugar,
  datos,
  plan,
  fechaDe,
  llegada,
}: {
  meta: Meta;
  estado: EstadoMeta;
  lugar: LugarDelPlan | null;
  datos: DatosDeHoy;
  plan: PlanMeta;
  fechaDe: (mes: number) => string;
  llegada: string | null;
}) {
  const { hoy, contexto } = datos;
  const $ = (x: number) => dinero(x, meta.moneda, 0);
  const sigue = plan.hitos.findIndex((h) => !h.listo);
  const conInflacion = meta.moneda === "ARS" && contexto.inflacionMensual > 0;
  return (
    <div className="flex flex-col gap-8">
      <ol aria-label="Tus hitos" className="relative grid grid-cols-4">
        <span aria-hidden className="absolute top-3.5 right-[12.5%] left-[12.5%] h-0.5 bg-border-strong" />
        {plan.hitos.map((h, i) => (
          <li key={h.proporcion} className="relative flex flex-col items-center gap-2 text-center">
            <span aria-hidden className={cn("flex size-7.5 items-center justify-center rounded-full border-2", h.listo ? "border-inverse bg-inverse text-on-inverse" : i === sigue ? "border-text bg-bg" : "border-border-strong bg-bg")}>
              {h.listo ? <Check className="size-4" strokeWidth={2.5} /> : i === sigue ? <span className="size-3 rounded-full bg-sol" /> : null}
            </span>
            <span className="flex flex-col">
              <span className="tabular font-display text-[17px] leading-6 font-bold">{NOMBRE_HITO[i]}</span>
              <span className="tabular text-chico text-text-2">{h.listo ? "Listo" : h.mes === null ? "Sin fecha" : mesAnio(fechaDe(h.mes))}</span>
            </span>
          </li>
        ))}
      </ol>
      <CaminoMeta
        puntos={plan.camino}
        mesFecha={plan.hastaFecha}
        mesLlegada={plan.llega}
        llegaFuera={plan.llegaFuera}
        textoLlegada={llegada && mesAnio(llegada)}
        formatoCorto={(v) => pesosCompacto(v, simboloMoneda(meta.moneda))}
        formatoMonto={$}
        etiquetaMes={(n) => mesAnio(sumarMeses(hoy, n))}
      />
      <p className="max-w-xl text-bajada-chica">
        Son {$(plan.aporte)} por mes {lugarExplicado(lugar, e.objetivoFinal)}
        {conInflacion && <> El Banco Central releva una inflación esperada de {porcentaje(contexto.inflacionMensual, 1)} por mes: lo que hoy cuesta {$(e.objetivoHoy)}, en {mesLargo(meta.fechaObjetivo)} costaría unos {$(e.objetivoFinal)}.</>}
      </p>
    </div>
  );
}
