/**
 * Reglas de los depósitos a plazo y de su garantía, leídas en los textos ordenados del Banco Central.
 *
 * - "Depósitos e inversiones a plazo" (texto al 11/09/2026, última comunicación "A" 8479), puntos 1.12.1.1, 1.12.3,
 *   1.13.2, 2.3.1.2 y 2.3.2: https://www.bcra.gob.ar/archivos/Pdfs/texord/t-depinv.pdf
 * - "Aplicación del sistema de seguro de garantía de los depósitos" (texto al 05/03/2026, última comunicación "A" 8407,
 *   vigente desde el 01/04/2026), punto 5.3: https://www.bcra.gob.ar/archivos/Pdfs/texord/t-seggar.pdf
 *
 * Leído el 17/12/2026. Cambian por comunicación del BCRA: revisarlos si sale una nueva.
 */

/** Hasta cuánto cubre el seguro por persona, sumando capital, intereses y el ajuste por CER de los depósitos en UVA. */
export const GARANTIA_DEPOSITOS = 50_000_000;

/** Plazo mínimo, en días corridos, de un plazo fijo a tasa fija en pesos o en dólares. */
export const PLAZO_MINIMO = 30;

/** Plazo mínimo de un plazo fijo en UVA para personas humanas, sea el tradicional o el precancelable. */
export const PLAZO_MINIMO_UVA = 90;

/** Desde qué día una persona humana puede pedir la cancelación del precancelable en UVA. */
export const PRECANCELABLE_UVA_DESDE = 30;
