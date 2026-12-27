/** Tipos de scripts/rueda.mjs (para los tests). */
export const HORA_APERTURA: number;
export const HORA_CIERRE: number;
export function fechaEnArgentina(ahora: Date): string;
export function fechaDeLaRueda(ahora: Date, sinRueda?: ReadonlySet<string>): string;
export function ruedaAbierta(ahora: Date, sinRueda?: ReadonlySet<string>): boolean;
export function debeGuardarFoto(yaHayFoto: boolean, ahora: Date, rueda: string): boolean;
export function diasSinRueda(feriados: { fecha: string; tipo?: string }[]): Set<string>;
export function cargarDiasSinRueda(ahora?: Date): Promise<Set<string>>;
