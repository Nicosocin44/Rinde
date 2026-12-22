"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PRO_ACTIVO } from "@/config/pro";
import { ContaleARindecito } from "./contale-a-rindecito";
import { Volver } from "./volver";

const SUGERENCIAS = ["Un viaje", "Un auto", "Un departamento", "Estudios", "Fondo de emergencia"];

/**
 * Crear una meta. La caja de Rindecito es la protagonista; armarla a mano queda al lado, como segunda opción. Es también
 * lo que se ve la primera vez, y lo que viene en la página para Google.
 */
export function CrearMeta({ onVolver, onAMano }: { /** Si ya hay metas, vuelve a la lista. */ onVolver?: () => void; onAMano: (nombre: string) => void }) {
  const [pregunto, setPregunto] = useState(false);
  return (
    <div className="flex flex-col">
      <div className="-mt-3">
        <Volver onVolver={onVolver} />
      </div>
      <div className="mt-2 grid gap-x-16 gap-y-6 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:grid-rows-[auto_1fr]">
        <h1 tabIndex={-1} className="text-h2 text-balance outline-none">
          {onVolver ? "¿Cuál es la próxima?" : "¿Cuánto tengo que juntar por mes para mi meta?"}
        </h1>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {PRO_ACTIVO ? (
            <ContaleARindecito onPreguntar={() => setPregunto(true)} />
          ) : (
            <section aria-labelledby="crear-titulo" className="sobre-color rounded-(--radius-panel) bg-lila p-5 sm:p-7">
              <h2 id="crear-titulo" className="text-h3">
                ¿Qué querés lograr?
              </h2>
              <ul className="mt-3 flex flex-col">
                {SUGERENCIAS.map((s) => (
                  <li key={s} className="border-b border-border last:border-0">
                    <button type="button" onClick={() => onAMano(s)} className="flex min-h-12 w-full items-center text-left font-display text-[17px] font-medium underline-offset-4 hover:underline">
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
            {pregunto ? "¿Te cierra la cuenta? Guardala como meta y ves cómo venís cada mes." : "Decís qué querés, cuánto cuesta y para cuándo. Después cargás lo que vas poniendo y ves cómo venís."}
          </p>
          <Button tamano="lg" onClick={() => onAMano("")}>
            {pregunto ? "Guardar mi meta" : "Prefiero armarla a mano"}
          </Button>
        </div>
      </div>
    </div>
  );
}
