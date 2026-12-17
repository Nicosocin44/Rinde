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
  /** Lo propio de esta letra, en una o dos frases. Solo hechos de los comunicados, y que sigan siendo ciertos con el tiempo. */
  nota: string;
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
    nota: "Nació a casi dos años de plazo, por eso es un BONCAP y no una LECAP. En la reapertura de septiembre de 2026 se llevó uno de cada tres pesos que colocó el Tesoro ese día.",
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
    nota: "La más grande de las tres fue la de octubre: se llevó el 41 % de lo que colocó el Tesoro ese día, y aun así quedó afuera el 42 % de lo que le ofrecieron.",
  },
  {
    ticker: "S16F7",
    emision: "2026-11-30",
    tem: 0.022,
    completas: true,
    licitaciones: [{ fecha: "2026-11-26", liquidacion: "2026-11-30", precio: 100, tirea: 0.2984, millones: 7_000_000 }],
    nota: "Fue la que más plata juntó ese día: uno de cada cuatro pesos. Hubo más ofertas que lugar, así que quienes pidieron justo la tasa de corte recibieron el 89,6 % de lo que querían.",
  },
  {
    ticker: "S26F7",
    emision: "2026-10-30",
    tem: 0.021,
    completas: true,
    licitaciones: [{ fecha: "2026-10-28", liquidacion: "2026-10-30", precio: 100, tirea: 0.2832, millones: 2_078_224 }],
    nota: "Le ofrecieron $ 3,8 billones y el Tesoro tomó poco más de la mitad: quienes pedían más de 2,10 % por mes quedaron afuera.",
  },
  {
    ticker: "S16A7",
    emision: "2026-12-15",
    tem: 0.0236,
    completas: true,
    licitaciones: [{ fecha: "2026-12-11", liquidacion: "2026-12-15", precio: 100, tirea: 0.323, millones: 3_723_549 }],
    nota: "Salió en la última licitación de 2026 y fue la que más juntó: más de la cuarta parte de lo que colocó el Tesoro ese día. Casi todas las ofertas entraron.",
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
    nota: "Empezó chico: en su primera licitación juntó uno de cada veinte pesos de ese día. En las dos reaperturas del mes siguiente tomó casi siete veces esa plata.",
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
    nota: "Salió a casi un año y medio. En la reapertura de agosto de 2026 compartió licitación con la primera S29E7 y colocó un poco más que ella, con cuatro meses más de plazo.",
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
    nota: "En enero de 2026 salió con una colocación chica. En noviembre, con siete meses y medio por delante, el Tesoro tomó más de cuatro veces aquella plata y a una tasa más baja.",
  },
  {
    ticker: "S16L7",
    emision: "2026-11-30",
    tem: 0.025,
    completas: true,
    licitaciones: [{ fecha: "2026-11-26", liquidacion: "2026-11-30", precio: 100, tirea: 0.3449, millones: 3_795_267 }],
    nota: "Es la melliza larga de la S16F7: salieron el mismo día. Por esperar cinco meses más, el Tesoro aceptó pagar 0,30 puntos más por mes.",
  },
  {
    ticker: "S31G7",
    emision: "2026-12-15",
    tem: 0.026,
    completas: true,
    licitaciones: [{ fecha: "2026-12-11", liquidacion: "2026-12-15", precio: 100, tirea: 0.3607, millones: 1_863_839 }],
    nota: "Salió junto con la S16A7 y vence cuatro meses y medio después. Ese plazo extra le costó al Tesoro 0,24 puntos más por mes, y juntó la mitad de plata.",
  },
];

export const emisionPorTicker = new Map(EMISIONES.map((e) => [e.ticker, e]));
