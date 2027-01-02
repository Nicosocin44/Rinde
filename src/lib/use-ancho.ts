"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * Ancho del elemento, actualizado con ResizeObserver. Arranca en `inicial` (el servidor no conoce el ancho) y se mide
 * antes de pintar: si no, en el celular el primer dibujo se salía de la pantalla.
 */
export function useAncho<T extends HTMLElement>(inicial = 640) {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(inicial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { paddingLeft, paddingRight } = getComputedStyle(el);
    const medido = Math.round(el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight));
    if (medido > 0) setAncho(medido);
    const obs = new ResizeObserver(([e]) => {
      if (e) setAncho(Math.round(e.contentRect.width));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, ancho] as const;
}
