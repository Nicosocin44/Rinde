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
 * Quieta, la cifra es texto de corrido: las cajitas de cada dígito, con su columna del 0 al 9, existen solo mientras
 * rueda. Antes estaban siempre y Google leía "1 0123456789 . 6 0123456789…" en vez del precio.
 */
export function NumberTicker({ texto, valor, className }: { texto: string; valor: number; className?: string }) {
  const [visto, setVisto] = useState({ texto, valor });
  /** La rodada en curso: de qué texto viene. null si la cifra está quieta. */
  const [rodada, setRodada] = useState<{ desde: string; tono: "sube" | "baja"; n: number } | null>(null);
  const [rodadas, setRodadas] = useState(0);
  if (valor !== visto.valor || texto !== visto.texto) {
    // Patrón "guardar información de renders anteriores": React lo procesa antes de pintar.
    setVisto({ texto, valor });
    if (valor !== visto.valor) {
      setRodada({ desde: visto.texto, tono: valor > visto.valor ? "sube" : "baja", n: rodadas });
      setRodadas(rodadas + 1);
    }
  }

  const base = "tabular inline-flex whitespace-nowrap";
  if (!rodada) {
    return (
      <span className={cn(base, className)} aria-label={texto} role="text">
        {texto}
      </span>
    );
  }

  const caracteres = [...texto];
  const antes = [...rodada.desde];
  return (
    <span
      key={rodada.n}
      className={cn(base, rodada.tono === "sube" ? "tinte-sube" : "tinte-baja", className)}
      aria-label={texto}
      role="text"
      // El tinte (600 ms) termina después que los dígitos (560 ms): ahí la cifra vuelve a ser texto.
      onAnimationEnd={(e) => e.target === e.currentTarget && setRodada(null)}
    >
      {caracteres.map((c, i) => {
        // Desde la derecha: las unidades se comparan con las unidades.
        const lugar = caracteres.length - i;
        const previo = antes[antes.length - lugar] ?? "";
        if (!/\d/.test(c)) return <span key={lugar} aria-hidden>{c}</span>;
        return <Digito key={lugar} digito={Number(c)} desde={/\d/.test(previo) ? Number(previo) : null} />;
      })}
    </span>
  );
}

function Digito({ digito, desde }: { digito: number; desde: number | null }) {
  const rueda = desde !== null && desde !== digito;
  // Mientras rueda, el dígito invisible fija el ancho y el alto exactos (cifras tabulares: todas miden lo mismo).
  return (
    <span aria-hidden className="relative inline-block overflow-hidden">
      <span className={rueda ? "invisible" : undefined}>{digito}</span>
      {rueda && (
        <span className="rueda-digito absolute inset-x-0 top-0 flex flex-col items-center" style={{ "--desde": desde, "--hasta": digito } as CSSProperties}>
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
