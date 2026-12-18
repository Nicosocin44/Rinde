"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/**
 * Avisa qué dice la dirección en un parámetro (?activo=USDT) y no dibuja nada. Ese dato solo se sabe en el navegador, y
 * el componente que lo lee no viene en la página: leyéndolo acá aparte, el contenido sí viene (Google lo ve) y no se
 * dibuja dos veces.
 */
export function LeerParametro({ nombre, onValor }: { nombre: string; onValor: (valor: string | null) => void }) {
  return (
    <Suspense fallback={null}>
      <Lector nombre={nombre} onValor={onValor} />
    </Suspense>
  );
}

function Lector({ nombre, onValor }: { nombre: string; onValor: (valor: string | null) => void }) {
  const valor = useSearchParams().get(nombre);
  useEffect(() => onValor(valor), [valor, onValor]);
  return null;
}
