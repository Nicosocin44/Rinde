"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * Interacción firma 1: cuando un precio cambia, los dígitos ruedan como un odómetro (solo los que
 * cambian) y la cifra se tiñe de verde o rojo durante 600 ms. Sin parpadeos.
 *
 * Recibe el texto ya formateado (es-AR) y el valor numérico para saber si subió o bajó.
 * Los dígitos se alinean desde la derecha, así una cifra que gana un dígito no desplaza al resto.
 *
 * Quieta, la cifra es texto común: la columna del 0 al 9 existe solo mientras el dígito rueda. Antes estaba siempre y
 * Google leía "1 0123456789 6 0123456789…" en vez del precio.
 */
export function NumberTicker({ texto, valor, className }: { texto: string; valor: number; className?: string }) {
  const [anterior, setAnterior] = useState(valor);
  const [tono, setTono] = useState<"sube" | "baja" | null>(null);
  const [pulso, setPulso] = useState(0);
  if (valor !== anterior) {
    // Patrón "guardar información de renders anteriores": React lo procesa antes de pintar.
    setAnterior(valor);
    setTono(valor > anterior ? "sube" : "baja");
    setPulso((p) => p + 1);
  }

  const caracteres = [...texto];
  return (
    <span
      // Dos clases que alternan reinician el tinte sin volver a montar la cifra (como Destello): montarla de nuevo le
      // sacaba a cada dígito el valor de antes, y no rodaba.
      className={cn("tabular inline-flex whitespace-nowrap", tono && `tinte-${tono}-${pulso % 2}`, className)}
      aria-label={texto}
      role="text"
    >
      {caracteres.map((c, i) => {
        // Clave desde la derecha: la posición de unidades siempre es la misma columna.
        const clave = caracteres.length - i;
        return /\d/.test(c) ? <Digito key={clave} digito={Number(c)} /> : <span key={`s${clave}-${c}`} aria-hidden>{c}</span>;
      })}
    </span>
  );
}

function Digito({ digito }: { digito: number }) {
  const [actual, setActual] = useState(digito);
  /** El dígito del que viene rodando; null si está quieto. */
  const [desde, setDesde] = useState<number | null>(null);
  if (digito !== actual) {
    setDesde(actual);
    setActual(digito);
  }
  // Mientras rueda, el dígito invisible fija el ancho y el alto exactos (cifras tabulares: todas miden lo mismo).
  return (
    <span aria-hidden className="relative inline-block overflow-hidden">
      <span className={desde === null ? undefined : "invisible"}>{digito}</span>
      {desde !== null && (
        <span
          key={`${desde}-${digito}`}
          className="rueda-digito absolute inset-x-0 top-0 flex flex-col items-center"
          style={{ "--desde": desde, "--hasta": digito } as CSSProperties}
          onAnimationEnd={() => setDesde(null)}
        >
          {"0123456789".split("").map((n) => (
            <span key={n} className="block h-[1lh]">
              {n}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
