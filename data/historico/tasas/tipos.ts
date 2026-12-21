/** Foto de las tasas de un día (la guarda scripts/guardar-tasas.mjs). Tasas como fracción; null si no informó. */
export type FotoTasas = {
  /** Plazo fijo a 30 días por banco (nombre como lo informa el BCRA). */
  plazoFijo: Record<string, { tna: number | null; tnaNoClientes: number | null }>;
  /** Billeteras y cuentas remuneradas. */
  cuentas: Record<string, { tna: number; tope: number | null; fecha: string | null }>;
  /**
   * Fondos money market, desde la rueda del 16/12/2026 (Mercado Pago rinde con Mercado Fondo). `tna`: la de los últimos 7 días.
   * `vcp`: el valor de la cuotaparte en `fecha`, que puede ser la del día anterior si el fondo todavía no informó.
   */
  fondos?: Record<string, { tna: number; vcp: number; fecha: string | null }>;
  /** LECAPs y BONCAPs: precio por 100 VN y TEA. */
  letras: Record<string, { precio: number; tea: number; vencimiento: string | null; dias: number | null }>;
  /** Las letras se guardaron con la rueda abierta: todavía no es el precio de cierre. */
  letrasSinCierre?: boolean;
};
