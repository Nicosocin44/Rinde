type Consulta = (sql: string, valores?: unknown[]) => Promise<Record<string, unknown>[]>;
export type Copia = { version: number; creada: string; tablas: { esquema: string; tabla: string; columnas: string[]; filas: string[] }[] };
export function copiar(consulta: Consulta): Promise<Copia>;
export function restaurar(consulta: Consulta, copia: Copia): Promise<Record<string, number>>;
