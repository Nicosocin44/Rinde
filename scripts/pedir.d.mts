/** Tipos de scripts/pedir.mjs (para los tests). */
export function pedirJson(url: string, opciones?: RequestInit & { intentos?: number; espera?: number; limite?: number }): Promise<unknown>;
