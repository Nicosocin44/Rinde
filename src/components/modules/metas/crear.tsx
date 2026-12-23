"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PRO_ACTIVO } from "@/config/pro";
import type { Meta } from "@/lib/calculos";
import { ContaleARindecito } from "./contale-a-rindecito";
import type { DatosDeHoy } from "./tipos";
import { Volver } from "./volver";

const SUGERENCIAS = ["Un viaje", "Un auto", "Un departamento", "Estudios", "Fondo de emergencia"];

/**
 * Crear una meta. La caja de Rindecito es la protagonista; armarla a mano queda al lado, como segunda opción. Es también
 * lo que se ve la primera vez, y lo que viene en la página para Google.
 */
export function CrearMeta({
  datos,
  onVolver,
  onAMano,
  onGuardar,
}: {
  datos: DatosDeHoy;
  /** Si ya hay metas, vuelve a la lista. */
  onVolver?: () => void;
  /** Abre el formulario, con lo que ya se sepa de la meta. */
  onAMano: (inicial: Partial<Meta>) => void;
  onGuardar: (m: Meta) => Promise<void>;
}) {
  /** La cuenta de Rindecito está a la vista: ahí mismo se guarda o se cambia, no hace falta otro camino. */
  const [conCuenta, setConCuenta] = useState(false);
  return (
    <div className="flex flex-col">
      <div className="-mt-3">
        <Volver onVolver={onVolver} />
      </div>
      <div className="mt-2 grid grid-cols-1 gap-x-16 gap-y-6 max-[339px]:mt-0 max-[339px]:gap-y-4 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:grid-rows-[auto_1fr]">
        <h1 tabIndex={-1} className="text-h2 text-balance outline-none max-[339px]:text-h3">
          {onVolver ? "¿Cuál es la próxima?" : "¿Cuánto tengo que juntar por mes para mi meta?"}
        </h1>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {PRO_ACTIVO ? (
            <ContaleARindecito datos={datos} onCuenta={setConCuenta} onGuardar={onGuardar} onAMano={onAMano} />
          ) : (
            <section aria-labelledby="crear-titulo" className="sobre-color rounded-(--radius-panel) bg-lila p-5 sm:p-7">
              <h2 id="crear-titulo" className="text-h3">
                ¿Qué querés lograr?
              </h2>
              <ul className="mt-3 flex flex-col">
                {SUGERENCIAS.map((s) => (
                  <li key={s} className="border-b border-border last:border-0">
                    <button type="button" onClick={() => onAMano({ nombre: s })} className="flex min-h-12 w-full items-center text-left font-display text-[17px] font-medium underline-offset-4 hover:underline">
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="flex flex-col items-start gap-4">
          <p className="max-w-md text-bajada">
            {conCuenta ? "¿Te cierra la cuenta? Guardala y, cada vez que pongas plata, la sumás acá y ves cómo venís." : "Decís qué querés, cuánto cuesta y para cuándo. Después cargás lo que vas poniendo y ves cómo venís."}
          </p>
          {!conCuenta && (
            <Button tamano="lg" onClick={() => onAMano({})}>
              Prefiero armarla a mano
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
