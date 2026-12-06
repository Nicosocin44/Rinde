/** Tipos de scripts/rueda.mjs (para los tests). */
export const HORA_APERTURA: number;
export const HORA_CIERRE: number;
export function fechaEnArgentina(ahora: Date): string;
export function fechaDeLaRueda(ahora: Date, feriados?: ReadonlySet<string>): string;
export function ruedaAbierta(ahora: Date, feriados?: ReadonlySet<string>): boolean;
export function debeGuardarFoto(yaHayFoto: boolean, ahora: Date, rueda: string): boolean;
export function cargarFeriados(ahora?: Date): Promise<Set<string>>;
