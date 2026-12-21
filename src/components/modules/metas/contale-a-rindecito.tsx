"use client";

import { ArrowUp } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Monograma } from "@/components/modules/rindecito/monograma";
import { PRO_ACTIVO } from "@/config/pro";
import { preguntarARindecito } from "@/lib/rindecito/abrir";

/** El ejemplo del campo. Con espacio duro entre "$" y el número, para que no se corten en el celular. */
const EJEMPLO = "Tengo un viaje a Bariloche en dos meses. Cuesta $\u00a01.500.000 y ya junté $\u00a0300.000. ¿Cuánto tengo que poner por mes?";

/** El mismo tope que el campo de Rindecito (RINDECITO.largoPregunta), sin traer sus reglas a esta página. */
const LARGO = 400;

/**
 * "Contale tu meta a Rindecito": la persona escribe su meta como se la contaría a alguien ("tengo un viaje a Bariloche
 * en dos meses…") y Rindecito le hace la cuenta con la misma fórmula que esta página. Abre el panel de Rindecito con la
 * pregunta ya enviada. Rindecito es de Rinde Pro: sin Pro, el panel lo explica y la pregunta queda escrita.
 */
export function ContaleARindecito() {
  const [texto, setTexto] = useState("");
  if (!PRO_ACTIVO) return null;

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    preguntarARindecito(t);
    setTexto("");
  };
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  };

  return (
    <section aria-labelledby="contale-titulo" className="mb-6 rounded-(--radius-card) bg-surface-2 p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-inverse text-on-inverse">
          <Monograma className="-mt-0.5 text-[21px]" />
        </span>
        <div className="min-w-0">
          <h3 id="contale-titulo" className="text-h3">
            Contale tu meta a Rindecito
          </h3>
          <p className="text-chico text-text-2">Con tus palabras. Te dice cuánto poner por mes, con las tasas de hoy.</p>
        </div>
      </div>
      <form
        className="mt-5 flex items-end gap-2 rounded-[22px] border border-border-strong bg-surface py-1.5 pr-1.5 pl-4 focus-within:border-text-3"
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
      >
        <label htmlFor="contale-meta" className="sr-only">
          Tu meta
        </label>
        <textarea
          id="contale-meta"
          rows={2}
          value={texto}
          maxLength={LARGO}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          placeholder={EJEMPLO}
          enterKeyHint="send"
          className="field-sizing-content max-h-40 min-h-16 flex-1 resize-none bg-transparent py-2 text-[16px] leading-6 text-text outline-none placeholder:text-text-3"
        />
        <button
          type="submit"
          aria-label="Preguntarle a Rindecito"
          disabled={!texto.trim()}
          className="presionable inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-inverse text-on-inverse disabled:opacity-30"
        >
          <ArrowUp className="size-[18px]" strokeWidth={2} />
        </button>
      </form>
      <p className="mt-2.5 text-micro text-text-3">Rindecito es parte de Rinde Pro. Es una cuenta, no una recomendación.</p>
    </section>
  );
}
