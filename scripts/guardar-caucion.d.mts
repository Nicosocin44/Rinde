/** Tipos de scripts/guardar-caucion.mjs (para los tests). */
export type FilaCaucionByma = {
  symbol: string;
  underlyingSymbol: string;
  maturityDate: string;
  daysToMaturity: number;
  trade?: number | null;
  vwap?: number | null;
  volumeAmount?: number | null;
  previousSettlementPrice?: number | null;
  tradeHour?: string | null;
};

export function filasDePesos(respuesta: unknown): FilaCaucionByma[];
export function debeGuardar(nuevas: FilaCaucionByma[], guardadas: FilaCaucionByma[] | null): boolean;
