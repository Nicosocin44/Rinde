"use client";

import { useMemo, useState } from "react";
import { CompartirResultado } from "@/components/ui/compartir";
import { CifraPorcentaje } from "@/components/ui/cifra";
import { Renglon } from "@/components/ui/renglon";
import { cuentaTasas, TASA, type TipoTasa } from "@/lib/calculadoras/cuentas";
import { porcentaje } from "@/lib/format";
import { Frase, HuecoLista, HuecoNumero } from "./frase";
import { MarcoCalculadora, Respuesta } from "./marco";
import { TituloCalculadora } from "./titulo";

const TIPOS: { valor: TipoTasa; etiqueta: string }[] = [
  { valor: "tna", etiqueta: "TNA" },
  { valor: "tea", etiqueta: "TEA" },
  { valor: "tem", etiqueta: "TEM" },
];

const EXPLICACION: Record<TipoTasa, { corta: string; larga: string }> = {
  tna: { corta: "la que publican los bancos", larga: "Tasa nominal anual. Es la que ves en los carteles. No cuenta lo que ganás al volver a poner los intereses, así que dos TNA iguales pueden rendir distinto." },
  tea: { corta: "lo que ganás en un año", larga: "Tasa efectiva anual. Es lo que rinde en un año si volvés a poner los intereses cada vez. Es la que sirve para comparar." },
  tem: { corta: "lo que ganás en un mes", larga: "Tasa efectiva mensual. Es lo que rinde en un mes de 30 días. Así se cotizan las LECAPs." },
};

export function ConversorTasas() {
  const [valor, setValor] = useState<number>(TASA.valor);
  const [tipo, setTipo] = useState<TipoTasa>(TASA.tipo);
  const [dias, setDias] = useState<number>(TASA.dias);
  const r = useMemo(() => cuentaTasas(valor, tipo, dias), [valor, tipo, dias]);
  // La respuesta es la que sirve para comparar (TEA). Si ya la tenés, la que publican los bancos (TNA).
  const principal: TipoTasa = tipo === "tea" ? "tna" : "tea";
  const otra = TIPOS.find((t) => t.valor !== tipo && t.valor !== principal)!.valor;
  const cada = dias === 1 ? "todos los días" : `cada ${dias} días`;

  return (
    <MarcoCalculadora
      tema="celeste"
      ancla="tasas"
      titulo={<TituloCalculadora corto="Conversor de tasas">TNA, TEA y TEM: la misma tasa, tres formas de contarla</TituloCalculadora>}
      frase={
        <Frase etiqueta="Tu tasa">
          Tengo una <HuecoLista etiqueta="Tipo de tasa" valor={tipo} onChange={setTipo} opciones={TIPOS} /> del <HuecoNumero etiqueta="Tasa" valor={valor} onChange={setValor} sufijo="%" min={0} max={1000} paso={0.5} decimales={2} cola="," /> que paga
          los intereses cada <HuecoNumero etiqueta="Cada cuánto paga" valor={dias} onChange={(v) => setDias(Math.max(1, Math.round(v)))} sufijo={dias === 1 ? "día" : "días"} min={1} max={365} cola="." />
        </Frase>
      }
      respuesta={
        <Respuesta
          tema="celeste"
          etiqueta={`Es una ${principal.toUpperCase()} de`}
          cifra={<CifraPorcentaje fraccion={r[principal]} decimales={2} className="font-display text-[56px] leading-[0.92] font-extrabold tracking-[-0.035em] sm:text-[72px]" />}
          nota={principal === "tea" ? "Es lo que ganás en un año si volvés a poner los intereses." : "Es la que publican los bancos."}
          datos={[
            { k: `${otra.toUpperCase()}, ${EXPLICACION[otra].corta}`, v: porcentaje(r[otra], 2) },
            { k: `${tipo.toUpperCase()}, la que escribiste`, v: porcentaje(r[tipo], 2) },
          ]}
        >
          <CompartirResultado
            tamano="sm"
            texto="Compartir"
            color="celeste"
            titulo={`${porcentaje(valor / 100, 2)} ${tipo.toUpperCase()} equivale a`}
            cifra={`${porcentaje(r[principal], 2)} ${principal.toUpperCase()}`}
            detalle={`${porcentaje(r.tna, 2)} TNA · ${porcentaje(r.tem, 2)} TEM, con intereses ${cada}.`}
            nombreArchivo="tasas"
          />
        </Respuesta>
      }
    >
      <div className="border-t border-border">
        {TIPOS.map(({ valor: t, etiqueta }) => (
          <Renglon key={t} titulo={`Qué es la ${etiqueta}`} respuesta={EXPLICACION[t].corta}>
            <p className="max-w-2xl text-bajada-chica">{EXPLICACION[t].larga}</p>
          </Renglon>
        ))}
        <Renglon titulo="Cada cuánto paga" respuesta="30 días o todos los días">
          <p className="max-w-2xl text-bajada-chica">Un plazo fijo paga al vencer: cada 30 días, si lo renovás todos los meses. Una billetera o un fondo de dinero paga todos los días: poné 1. Cuanto más seguido, más rinde la misma TNA.</p>
        </Renglon>
      </div>
    </MarcoCalculadora>
  );
}
