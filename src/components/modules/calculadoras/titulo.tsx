"use client";

import { useTituloCompacto } from "@/components/shell/page-header";

/** La pregunta de la calculadora: es el título de la página. En el celular, al bajar, `corto` pasa a la barra de arriba. */
export function TituloCalculadora({ corto, children }: { corto: string; children: string }) {
  const ref = useTituloCompacto<HTMLHeadingElement>(corto);
  return (
    <h1 ref={ref} className="text-h2 text-balance">
      {children}
    </h1>
  );
}
