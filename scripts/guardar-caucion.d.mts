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

export type DiaDeCaucion = { hasta: string | null; plazos: Record<string, { tna: number; ultima: number | null; monto: number }> };

export function diaDeCaucion(filas: FilaCaucionByma[]): { fecha: string; dia: DiaDeCaucion } | null;
export function guardarEnHistorial(filas: FilaCaucionByma[], carpeta?: string): Promise<boolean>;
export function filasDePesos(respuesta: unknown): FilaCaucionByma[];
export function debeGuardar(nuevas: FilaCaucionByma[], guardadas: FilaCaucionByma[] | null): boolean;
