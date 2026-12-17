import type { ReactNode } from "react";
import type { Pregunta } from "@/lib/activos/preguntas";

/**
 * Preguntas frecuentes a la vista, en dos columnas: nada de acordeones, que esconden la respuesta. Las respuestas salen
 * de `lib/activos/preguntas`, `lib/activos/letras` y `lib/preguntas`, con los números de hoy.
 */
export function Preguntas({ id, titulo, preguntas, children }: { id: string; titulo: string; preguntas: Pregunta[]; children?: ReactNode }) {
  if (preguntas.length === 0) return null;
  return (
    <section aria-labelledby={id} className="mt-12 lg:mt-16">
      <h2 id={id} className="mb-4 text-h3">
        {titulo}
      </h2>
      <div className="grid gap-x-14 sm:grid-cols-2">
        {preguntas.map((p) => (
          <Respuesta key={p.pregunta} {...p} />
        ))}
        {children}
      </div>
    </section>
  );
}

export function Respuesta({ pregunta, respuesta }: Pregunta) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-border py-4">
      <h3 className="text-[15px] font-medium">{pregunta}</h3>
      <p className="tabular max-w-[60ch] text-chico text-pretty text-text-2">{respuesta}</p>
    </div>
  );
}
