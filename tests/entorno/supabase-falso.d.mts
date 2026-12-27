import type { PGlite, Transaction } from "@electric-sql/pglite";

export const PUERTO_FALSO: number;
export const CLAVE_PUBLICA_FALSA: string;
export const CLAVE_SECRETA_FALSA: string;
export function crearBase(carpeta?: string): Promise<PGlite>;
export function como<T>(db: PGlite, quien: { rol: string; datos?: object }, fn: (tx: Transaction) => Promise<T>): Promise<T>;
export function levantarFalso(opciones?: { puerto?: number }): Promise<{ db: PGlite; cerrar: () => Promise<void> }>;
