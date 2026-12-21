/**
 * Cargar la cartera con fotos de las operaciones (Rinde Pro). Todo lo que define cuánto se puede usar vive acá.
 *
 * Modelo: Claude Haiku 5.5, el mismo de Rindecito (US$ 0,10 por millón de tokens de entrada y US$ 0,50 de salida).
 * Benja (21/12/2026): "probemos con haiku por el momento". Una foto achicada a 2.000 px son unos 2.400 tokens de imagen;
 * con las instrucciones y la respuesta, cuesta alrededor de US$ 0,002. Con el cupo diario, una cuenta Pro no puede
 * pasar de US$ 0,60 por mes.
 */
export const FOTOS = {
  modelo: "claude-haiku-5-5",
  esfuerzo: "medium",
  /** Fotos por día por cuenta Pro. */
  porDia: 10,
  /** Tope de todo el sitio por día: si algo anda mal (o alguien abusa), se frena hasta mañana. */
  porDiaTotal: 1000,
  /** Fotos por vez (cada una es un pedido aparte). */
  porVez: 5,
  /** Lado más largo de la foto, en píxeles, después de achicarla en el navegador. */
  ladoMaximo: 2000,
  /** Tamaño máximo de la foto ya achicada, en base64 (unos 3 MB): Vercel no acepta pedidos de más de 4,5 MB. */
  largoMaximo: 4_000_000,
  /** Movimientos por foto que se toman, como máximo. */
  movimientosPorFoto: 50,
  /** Tokens de salida (incluye lo que piensa el modelo). */
  maxTokens: 8000,
} as const;

export const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"] as const;
export type TipoImagen = (typeof TIPOS_IMAGEN)[number];
