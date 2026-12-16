/**
 * Rinde Pro. El precio vive solo acá ($ 5.000 por mes, definido por los fundadores el 16/12/2026).
 *
 * El plan se enciende cuando hay credenciales de Mercado Pago en el entorno. En producción van las de la cuenta de
 * Rinde (cobra de verdad); en Preview y en desarrollo, las de prueba. Sin credenciales, el modo Pro queda abierto.
 */
export const PRO_ACTIVO = Boolean(process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY);

export const pro = {
  /** Pesos por mes. */
  precioMensual: 5000,
  /** Lo que aparece en el resumen de Mercado Pago (máximo 60 caracteres). */
  motivo: "Rinde Pro (mensual)",
  /** Días de gracia después de la fecha de cobro, por si el cobro se demora. */
  diasDeGracia: 3,
} as const;
