/**
 * Cómo colocó el Tesoro cada LECAP y BONCAP vigente: cuándo salió, qué tasa capitaliza y a qué precio la volvió a ofrecer.
 *
 * ORIGEN (leído el 17/12/2026): los comunicados "Llamado a licitación…" (fecha de emisión, base 30/360) y "Resultado de la
 * licitación…" (tasa, precio de corte, TIREA y montos) de la Secretaría de Finanzas, en argentina.gob.ar/noticias.
 *
 * CÓMO SE VERIFICÓ: el valor final sale de la tasa de emisión (`valorFinalOficial`), y con él la TIREA de cada reapertura da
 * lo mismo que publicó el Ministerio, al centésimo (tests/letras.test.ts). Los montos de las letras con `completas: true`
 * suman el valor nominal en circulación que informa el último comunicado.
 *
 * CUÁNDO SE TOCA: en cada licitación (dos por mes). Una letra nueva va acá y en data/ar/lecaps.ts; hasta entonces, si
 * ArgentinaDatos todavía no la publica, la letra no aparece en el sitio.
 */

export type Licitacion = {
  /** El día que se licitó. */
  fecha: string;
  /** El día que se pagó y se entregó. */
  liquidacion: string;
  /** Precio de corte por cada 100 de valor nominal (100 = la primera vez). */
  precio: number;
  /** TIREA de corte que informó el Ministerio (fracción, base 30/360). */
  tirea: number;
  /** Valor efectivo adjudicado, en millones de pesos. */
  millones: number;
};

export type EmisionLetra = {
  ticker: string;
  emision: string;
  /** Tasa efectiva mensual que capitaliza desde la emisión hasta el vencimiento (fracción). */
  tem: number;
  /** true = están todas sus licitaciones. false = la primera y alguna reapertura: no se dice cuántas hubo. */
  completas: boolean;
  licitaciones: readonly [Licitacion, ...Licitacion[]];
};

export const EMISIONES: EmisionLetra[] = [
  {
    ticker: "T15E7",
    emision: "2025-01-31",
    tem: 0.0205,
    completas: false,
    licitaciones: [
      { fecha: "2025-01-29", liquidacion: "2025-01-31", precio: 100, tirea: 0.2757, millones: 4_362_026 },
      { fecha: "2026-09-28", liquidacion: "2026-09-30", precio: 149.45, tirea: 0.2936, millones: 2_848_264 },
    ],
  },
  {
    ticker: "S29E7",
    emision: "2026-08-31",
    tem: 0.0225,
    completas: true,
    licitaciones: [
      { fecha: "2026-08-27", liquidacion: "2026-08-31", precio: 100, tirea: 0.306, millones: 2_379_233 },
      { fecha: "2026-10-14", liquidacion: "2026-10-16", precio: 104.192, tirea: 0.2747, millones: 2_705_963 },
      { fecha: "2026-11-11", liquidacion: "2026-11-13", precio: 106, tirea: 0.2808, millones: 2_154_197 },
    ],
  },
  {
    ticker: "S16F7",
    emision: "2026-11-30",
    tem: 0.022,
    completas: true,
    licitaciones: [{ fecha: "2026-11-26", liquidacion: "2026-11-30", precio: 100, tirea: 0.2984, millones: 7_000_000 }],
  },
  {
    ticker: "S26F7",
    emision: "2026-10-30",
    tem: 0.021,
    completas: true,
    licitaciones: [{ fecha: "2026-10-28", liquidacion: "2026-10-30", precio: 100, tirea: 0.2832, millones: 2_078_224 }],
  },
  {
    ticker: "S16A7",
    emision: "2026-12-15",
    tem: 0.0236,
    completas: true,
    licitaciones: [{ fecha: "2026-12-11", liquidacion: "2026-12-15", precio: 100, tirea: 0.323, millones: 3_723_549 }],
  },
  {
    ticker: "T30A7",
    emision: "2025-10-31",
    tem: 0.0255,
    completas: false,
    licitaciones: [
      { fecha: "2025-10-29", liquidacion: "2025-10-31", precio: 100, tirea: 0.3528, millones: 346_145 },
      { fecha: "2025-11-05", liquidacion: "2025-11-10", precio: 102, tirea: 0.3423, millones: 1_314_691 },
      { fecha: "2025-11-26", liquidacion: "2025-11-28", precio: 103, tirea: 0.347, millones: 1_061_893 },
    ],
  },
  {
    ticker: "T31Y7",
    emision: "2025-12-15",
    tem: 0.024,
    completas: false,
    licitaciones: [
      { fecha: "2025-12-11", liquidacion: "2025-12-15", precio: 100, tirea: 0.3292, millones: 1_352_881 },
      { fecha: "2026-08-27", liquidacion: "2026-08-31", precio: 124, tirea: 0.3069, millones: 2_448_505 },
    ],
  },
  {
    ticker: "T30J7",
    emision: "2026-01-16",
    tem: 0.0258,
    completas: false,
    licitaciones: [
      { fecha: "2026-01-14", liquidacion: "2026-01-16", precio: 100, tirea: 0.3575, millones: 384_242 },
      { fecha: "2026-11-11", liquidacion: "2026-11-13", precio: 132.017, tirea: 0.3036, millones: 1_615_628 },
    ],
  },
  {
    ticker: "S16L7",
    emision: "2026-11-30",
    tem: 0.025,
    completas: true,
    licitaciones: [{ fecha: "2026-11-26", liquidacion: "2026-11-30", precio: 100, tirea: 0.3449, millones: 3_795_267 }],
  },
  {
    ticker: "S31G7",
    emision: "2026-12-15",
    tem: 0.026,
    completas: true,
    licitaciones: [{ fecha: "2026-12-11", liquidacion: "2026-12-15", precio: 100, tirea: 0.3607, millones: 1_863_839 }],
  },
];
