import type { CotizacionDolar, ProveedorDolar } from "@/lib/data/types";
import { fechaCorta, fechaLarga, pesos, porcentaje } from "@/lib/format";
import type { ContenidoImagen } from "@/lib/og";

/** Una pieza para Instagram: lo que va en la imagen, el texto del post y la descripción de la imagen (accesibilidad). */
export type PiezaInstagram = { contenido: ContenidoImagen; caption: string; alt: string };

const OTROS = ["oficial", "blue", "cripto"] as const;

/**
 * El dólar del día: el MEP grande, la brecha con el oficial, el oficial, el blue y el cripto, y dónde comprar más
 * barato (el primero del ranking por precio, sin mirar acuerdos comerciales). Null sin el MEP, o si el que hay es el
 * último válido y no el de ahora: publicar no se puede deshacer.
 */
export function armarDolar(cotizaciones: CotizacionDolar[], masBarato: ProveedorDolar | null): PiezaInstagram | null {
  const mep = cotizaciones.find((c) => c.id === "mep");
  if (!mep || mep.respaldo === "ultimo_valido") return null;
  const otros = OTROS.map((id) => cotizaciones.find((c) => c.id === id)).filter((c): c is CotizacionDolar => Boolean(c));
  const brecha = mep.brecha === null ? null : `Brecha con el oficial: ${porcentaje(mep.brecha, 1)}`;
  // La fecha es la del dato: un fin de semana, el MEP es el cierre del viernes.
  const fecha = new Date(mep.asOf);

  const contenido: ContenidoImagen = {
    etiqueta: `Dólar MEP · ${fechaCorta(fecha, false)}`,
    cifra: pesos(mep.venta, 2),
    color: "verde",
    detalle: brecha ?? undefined,
    filas: otros.map((c) => ({ k: c.nombre, v: pesos(c.venta, 0) })),
  };

  const caption = [
    `El dólar del ${fechaLarga(fecha).toLowerCase()}:`,
    "",
    `${mep.nombre}: ${pesos(mep.venta, 2)}`,
    ...otros.map((c) => `${c.nombre}: ${pesos(c.venta, 2)}`),
    ...(brecha ? ["", brecha] : []),
    "",
    masBarato ? `Más barato para comprar: ${masBarato.nombre}, a ${pesos(masBarato.compras, 2)}. El ranking completo está en el link de la bio.` : "Todas las cotizaciones están en el link de la bio.",
    "",
    "No es una recomendación de inversión.",
    "",
    "#dolar #dolarhoy #dolarmep #dolarblue #finanzaspersonales",
  ].join("\n");

  const alt = `Placa de Rinde con el dólar MEP a ${pesos(mep.venta, 2)}${otros.length ? `; ${otros.map((c) => `${c.nombre.toLowerCase()} ${pesos(c.venta, 0)}`).join(", ")}` : ""}.`;

  return { contenido, caption, alt };
}
