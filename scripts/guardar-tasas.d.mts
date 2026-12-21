/** Tipos de scripts/guardar-tasas.mjs (para los tests). */
import type { FotoTasas } from "../data/historico/tasas/tipos";

export function tasasDeFondos(lista: unknown[]): NonNullable<FotoTasas["fondos"]>;
export function combinarFoto(guardada: FotoTasas | undefined, nueva: Partial<FotoTasas>, momento: { ahora: Date; rueda: string; abierta: boolean }): FotoTasas;
