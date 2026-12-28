/**
 * Cargar la cartera con fotos de la tenencia y de las operaciones (Rinde Pro). Todo lo que define cuánto se puede usar vive acá.
 *
 * Modelo: Claude Haiku 5.5, el mismo de Rindecito (US$ 0,10 por millón de tokens de entrada y US$ 0,50 de salida).
 * Benja (21/12/2026): "probemos con haiku por el momento". Una foto achicada a 2.000 px son unos 2.400 tokens de imagen;
 * con las instrucciones y la respuesta, cuesta alrededor de US$ 0,002 (hasta US$ 0,008 si viene llena). Con el cupo
 * diario, una cuenta Pro que lo gaste todos los días cuesta alrededor de US$ 1,20 por mes.
 */
export const FOTOS = {
  modelo: "claude-haiku-5-5",
  esfuerzo: "medium",
  /** Fotos por día por cuenta Pro. */
  porDia: 20,
  /** Tope de todo el sitio por día: si algo anda mal (o alguien abusa), se frena hasta mañana. */
  porDiaTotal: 1000,
  /** Fotos por vez (cada una es un pedido aparte). */
  porVez: 10,
  /** Cuántas se leen al mismo tiempo. */
  aLaVez: 3,
  /** Lado más largo de la foto, en píxeles, después de achicarla en el navegador. */
  ladoMaximo: 2000,
  /** Tamaño máximo de la foto ya achicada, en base64 (unos 3 MB): Vercel no acepta pedidos de más de 4,5 MB. */
  largoMaximo: 4_000_000,
  /** Movimientos y posiciones por foto que se toman, como máximo. */
  movimientosPorFoto: 50,
  posicionesPorFoto: 50,
  /** Tokens de salida (incluye lo que piensa el modelo). */
  maxTokens: 14000,
} as const;

export const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"] as const;
export type TipoImagen = (typeof TIPOS_IMAGEN)[number];
