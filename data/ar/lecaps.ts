/**
 * LECAPs (letras) y BONCAPs (bonos) capitalizables del Tesoro.
 *
 * `vf` = valor final por cada 100 de valor nominal: lo que paga al vencimiento.
 *
 * ORIGEN DEL VALOR FINAL (17/12/2026): la tasa y la fecha de emisión de los comunicados del Ministerio de Economía
 * (data/ar/licitaciones.ts), capitalizadas con la base que fijan (30/360): VF = 100 × (1 + TEM)^(días/30). Un test
 * verifica que cada `vf` salga de ahí. La S30N6, ya vencida, conserva el valor derivado de los precios.
 *
 * Si aparece una letra nueva que no está en esta tabla, el servicio deriva su VF del precio y la TEA que publica
 * ArgentinaDatos y la marca como estimada. Ojo: ArgentinaDatos puede tardar días en sumarla (la S16A7 y la S31G7, emitidas
 * el 15/12/2026, no estaban el 17) y mientras tanto la letra no aparece. Hay que cargarla acá en cada licitación.
 */

export type LecapEstatica = {
  ticker: string;
  tipo: "LECAP" | "BONCAP";
  vencimiento: string;
  vf: number;
  vfEstimado: boolean;
};

export const LECAPS: LecapEstatica[] = [
  { ticker: "S30N6", tipo: "LECAP", vencimiento: "2026-11-30", vf: 129.889, vfEstimado: true },
  { ticker: "T15E7", tipo: "BONCAP", vencimiento: "2027-01-15", vf: 161.104, vfEstimado: false },
  { ticker: "S29E7", tipo: "LECAP", vencimiento: "2027-01-29", vf: 111.685, vfEstimado: false },
  { ticker: "S16F7", tipo: "LECAP", vencimiento: "2027-02-16", vf: 105.668, vfEstimado: false },
  { ticker: "S26F7", tipo: "LECAP", vencimiento: "2027-02-26", vf: 108.368, vfEstimado: false },
  { ticker: "S16A7", tipo: "LECAP", vencimiento: "2027-04-16", vf: 109.865, vfEstimado: false },
  { ticker: "T30A7", tipo: "BONCAP", vencimiento: "2027-04-30", vf: 157.341, vfEstimado: false },
  { ticker: "T31Y7", tipo: "BONCAP", vencimiento: "2027-05-31", vf: 151.563, vfEstimado: false },
  { ticker: "T30J7", tipo: "BONCAP", vencimiento: "2027-06-30", vf: 156.037, vfEstimado: false },
  { ticker: "S16L7", tipo: "LECAP", vencimiento: "2027-07-16", vf: 120.444, vfEstimado: false },
  { ticker: "S31G7", tipo: "LECAP", vencimiento: "2027-08-31", vf: 124.487, vfEstimado: false },
];

/** Patrón de tickers de capitalizables: S o T + día (2 dígitos) + mes (letra) + año (1 dígito). Ej.: S30N6, T15E7. */
export const PATRON_LECAP = /^[ST]\d{2}[A-Z]\d$/;

export function tipoPorTicker(ticker: string): "LECAP" | "BONCAP" {
  return ticker.startsWith("S") ? "LECAP" : "BONCAP";
}
