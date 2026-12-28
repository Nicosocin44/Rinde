"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { InstrumentoMeta, Meta } from "@/lib/calculos";
import { dinero, mesLargo } from "@/lib/format";
import { faltaLaTasa, lugarInicialDe, metaDesde, paraGuardar, type MetaContada } from "@/lib/metas/contada";
import { evaluarConLugar, paraElPlan } from "@/lib/metas/donde";
import { recordarLugar } from "@/lib/metas/lugar-guardado";
import { ElegirLugar } from "./elegir-lugar";
import { CifraGrande } from "@/components/ui/cifra-grande";
import { IconoMeta } from "./piezas";
import { alMep } from "./plata";
import type { DatosDeHoy } from "./tipos";

/** Lo que falta saber del lugar para que la cuenta sume lo que rinde. null = ya está. */
function loQueFaltaDelLugar(c: MetaContada, lugar: InstrumentoMeta | null): string | null {
  if (faltaLaTasa(lugar)) return `No tenemos la tasa de ${lugar!.nombre}. Poné cuánto te paga por año y la sumo a la cuenta.`;
  if (lugar || c.moneda === "USD") return null;
  return c.lugares.length > 1 ? "Ahí hay más de una opción. Elegí la tuya y la sumo a la cuenta." : "Por ahora no suma lo que rinde: elegí dónde la ponés.";
}

/**
 * La meta que entendió Rindecito, con la cuenta hecha: la misma fórmula y la misma forma que la tarjeta de una meta
 * guardada. De acá se guarda, se corrige en el formulario o se cuenta otra, sin salir de Metas.
 */
export function CuentaDeRindecito({
  contada,
  elegido,
  datos,
  onGuardar,
  onCambiar,
  onOtra,
}: {
  contada: MetaContada;
  /** El lugar que ya había elegido en la caja, por si no nombró ninguno al contarla. */
  elegido: InstrumentoMeta | null;
  datos: DatosDeHoy;
  onGuardar: (m: Meta) => Promise<void>;
  onCambiar: (borrador: Meta) => void;
  onOtra: () => void;
}) {
  const { hoy, contexto, lugares, mep } = datos;
  const titulo = useRef<HTMLHeadingElement>(null);
  const [lugar, setLugar] = useState(() => lugarInicialDe(contada, elegido));
  const [guardando, setGuardando] = useState(false);
  const borrador = useMemo(() => metaDesde(contada, lugar, hoy), [contada, lugar, hoy]);
  const { estado: e } = evaluarConLugar(borrador, lugares, contexto, hoy);
  const sinLetras = useMemo(() => paraElPlan(lugares), [lugares]);

  // La respuesta reemplaza al campo donde estaba el foco: el foco va con ella (y el lector de pantalla la lee).
  useEffect(() => titulo.current?.focus(), []);

  const $ = (x: number) => dinero(x, contada.moneda, 0);
  const equivale = contada.moneda === "USD" ? alMep(e.aporteNecesario, "USD", mep) : null;
  const sube = contada.moneda === "ARS" && Math.round(e.objetivoFinal) > Math.round(contada.objetivo);
  const falta = loQueFaltaDelLugar(contada, lugar);

  const guardar = async () => {
    setGuardando(true);
    if (contada.moneda === "ARS" && borrador.lugar) recordarLugar(borrador.lugar);
    await onGuardar(paraGuardar(borrador));
    setGuardando(false);
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <h2 id="contale-titulo" ref={titulo} tabIndex={-1} className="text-h3 min-w-0 text-balance break-words outline-none">
          {contada.nombre}
        </h2>
        <IconoMeta nombre={contada.nombre} className="size-7" />
      </div>

      <div className="mt-4" aria-live="polite">
        {e.cumplida ? (
          <p className="text-h2 text-balance">Con lo que ya juntaste, llegás.</p>
        ) : (
          <>
            <p className="text-chico font-medium">
              Poné por mes
              {equivale && <> · unos {equivale} al MEP</>}
            </p>
            <CifraGrande valor={e.aporteNecesario} moneda={contada.moneda} mejorSiBaja className="mt-1.5" />
            <p className="mt-2.5 text-chico font-medium">
              {e.aporteNecesario > 0 ? "y llegás en " : "y llegás igual en "}
              {mesLargo(contada.fechaObjetivo)}
            </p>
          </>
        )}
      </div>

      <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-border pt-4">
        <Dato que={contada.moneda === "ARS" ? "Cuesta hoy" : "Cuesta"} cuanto={$(contada.objetivo)} />
        {sube && <Dato que="Con la inflación esperada" cuanto={$(e.objetivoFinal)} />}
        {contada.ahorrado > 0 && <Dato que="Ya juntaste" cuanto={$(contada.ahorrado)} />}
      </dl>

      {(contada.moneda === "ARS" || contada.lugares.length > 0) && (
        <div className="mt-5 flex flex-col gap-3">
          <ElegirLugar
            etiqueta="Dónde ponés la plata"
            moneda={contada.moneda}
            lugares={sinLetras}
            usados={contada.lugares.length > 1 ? contada.lugares : []}
            tituloUsados="Donde dijiste"
            pregunta="Elegí tu billetera, broker o banco"
            valor={lugar}
            onChange={setLugar}
          />
          {falta && <p className="text-chico">{falta}</p>}
        </div>
      )}

      {/* Lado a lado si entran; en pantallas muy angostas, una abajo de la otra. */}
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variante="primario" tamano="lg" onClick={() => void guardar()} disabled={guardando} className="flex-1 px-4">
          Guardar meta
        </Button>
        <Button tamano="lg" onClick={() => onCambiar(borrador)} disabled={guardando} className="flex-1 px-4">
          Cambiar algo
        </Button>
      </div>
      <button type="button" onClick={onOtra} disabled={guardando} className="mt-1 flex min-h-11 items-center text-left text-chico font-semibold underline underline-offset-4">
        Contale otra
      </button>
    </>
  );
}

function Dato({ que, cuanto }: { que: string; cuanto: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-chico">{que}</dt>
      <dd className="tabular text-[17px] leading-6 font-semibold">{cuanto}</dd>
    </div>
  );
}
