"use client";

import { ArrowUp } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { Monograma } from "@/components/modules/rindecito/monograma";
import { preguntarARindecito } from "@/lib/rindecito/abrir";

/** Frases para arrancar: al tocarlas se escriben en el campo y se pueden cambiar. Con espacio duro entre "$" y el número. */
const FRASES = [
  "Un viaje a Brasil en 8 meses. Cuesta US$\u00a0800 y ya junté US$\u00a0200.",
  "El anticipo de un auto: $\u00a012.000.000 en un año y medio.",
  "Un fondo de emergencia de $\u00a0900.000 en 6 meses.",
];

/** El mismo tope que el campo de Rindecito (RINDECITO.largoPregunta), sin traer sus reglas a esta página. */
const LARGO = 400;

/**
 * "Contale tu meta a Rindecito": la persona escribe su meta como se la contaría a alguien y Rindecito le hace la cuenta
 * con la misma fórmula que esta página. Abre el panel de Rindecito con la pregunta ya enviada. Rindecito es de Rinde Pro:
 * sin Pro, el panel lo explica y la pregunta queda escrita.
 */
export function ContaleARindecito({ onPreguntar }: { onPreguntar?: () => void }) {
  const [texto, setTexto] = useState("");
  const campo = useRef<HTMLTextAreaElement>(null);

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    preguntarARindecito(t);
    setTexto("");
    onPreguntar?.();
  };
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  };

  return (
    <section aria-labelledby="contale-titulo" className="sobre-color rounded-(--radius-panel) bg-lila p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-inverse text-on-inverse">
          <Monograma className="-mt-0.5 text-[23px]" />
        </span>
        <div className="min-w-0">
          <h2 id="contale-titulo" className="text-h3">
            Contale tu meta a Rindecito
          </h2>
          <p className="text-chico">Con tus palabras. Te dice cuánto poner por mes.</p>
        </div>
      </div>
      <form
        className="mt-5 flex items-end gap-2 rounded-(--radius-card) bg-papel py-1.5 pr-1.5 pl-4 outline-2 outline-transparent focus-within:outline-tinta"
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
          ref={campo}
          rows={2}
          value={texto}
          maxLength={LARGO}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          placeholder="Qué querés, cuánto cuesta y para cuándo"
          enterKeyHint="send"
          className="field-sizing-content max-h-40 min-h-18 flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-6 text-text outline-none placeholder:text-text-3"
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
      <p id="contale-frases" className="mt-5 text-chico font-medium">
        O arrancá con una de estas
      </p>
      <ul aria-labelledby="contale-frases" className="mt-1 flex flex-col">
        {FRASES.map((f) => (
          <li key={f} className="border-b border-border last:border-0">
            <button
              type="button"
              onClick={() => {
                setTexto(f);
                campo.current?.focus();
              }}
              className="flex min-h-12 w-full items-center py-2.5 text-left font-display text-[16px] leading-[22px] font-medium tracking-[-0.008em] text-pretty underline-offset-4 hover:underline"
            >
              “{f}”
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-chico text-text-2">Rindecito es parte de Rinde Pro. Es una cuenta, no una recomendación.</p>
    </section>
  );
}
