import sharp from "sharp";
import { obtenerCotizaciones, obtenerRanking } from "@/lib/data";
import { imagenRinde } from "@/lib/og";
import { ordenarProveedores } from "@/lib/rankings/dolar";
import { armarDolar, type PiezaInstagram } from "./dolar";

/** Las piezas que se pueden publicar en Instagram, armadas con los datos del momento. Por ahora, el dólar del día. */
export const PLANTILLAS = {
  dolar: async (): Promise<PiezaInstagram | null> => {
    const [c, r] = await Promise.all([obtenerCotizaciones(), obtenerRanking("USD")]);
    if (!c.ok) return null;
    const masBarato = r.ok ? (ordenarProveedores(r.data.proveedores, "comprar")[0] ?? null) : null;
    return armarDolar(c.data, masBarato);
  },
} as const;

export type Plantilla = keyof typeof PLANTILLAS;
export const esPlantilla = (p: unknown): p is Plantilla => typeof p === "string" && Object.hasOwn(PLANTILLAS, p);

/** El formato vertical del feed (4:5), el más grande que no recorta Instagram. */
export const ANCHO = 1080;
export const ALTO = 1350;

/** La imagen de la pieza en JPEG: Instagram no acepta PNG. */
export async function jpegDe(pieza: PiezaInstagram): Promise<Buffer> {
  const png = await imagenRinde(pieza.contenido, { ancho: ANCHO, alto: ALTO });
  return sharp(Buffer.from(await png.arrayBuffer()))
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}
