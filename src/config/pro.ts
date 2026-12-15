/**
 * Rinde Pro. El precio vive solo acá (está a definir con los fundadores).
 *
 * El plan se enciende cuando hay credenciales de Mercado Pago en el entorno: hoy solo en Preview y en desarrollo.
 * En producción, mientras no estén, el modo Pro sigue abierto para todos, como hasta ahora.
 */
export const PRO_ACTIVO = Boolean(process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY);

export const pro = {
  /** Pesos por mes. */
  precioMensual: 3990,
  /** Lo que aparece en el resumen de Mercado Pago (máximo 60 caracteres). */
  motivo: "Rinde Pro (mensual)",
  /** Días de gracia después de la fecha de cobro, por si el cobro se demora. */
  diasDeGracia: 3,
} as const;
