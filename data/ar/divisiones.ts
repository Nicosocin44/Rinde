/**
 * Cuándo se dividió cada papel y en cuántos: "10:1" = cada uno pasó a ser 10; "1:3" = cada 3 pasaron a ser 1. Vale igual
 * para un split de la acción, para las acciones que se reparten gratis y para un cambio de ratio del CEDEAR: en los tres
 * cambia la cantidad que tenés y el precio de cada uno, no lo que vale el total. La fecha es la primera rueda con el
 * precio nuevo.
 *
 * Hace falta para Mi cartera: 10 YPF compradas en marzo de 2026 son 100 desde el 3/8/2026. Hasta `DIVISIONES_AL` vale
 * solo lo que está acá. Lo que venga después se detecta por el salto del precio (`conDivisiones`) si es un número claro;
 * igual conviene sumarlo y correr la fecha, una vez por mes.
 *
 * Fuentes:
 * - 22/10/2020: BYMA avisó el cambio de ratio de 39 programas, sin la lista. Están los que se ven en el precio.
 * - 17/11/2022: 33 programas, con sus ratios (Bloomberg Línea, 21/11/2022).
 * - 24/1/2024: 30 programas, con sus ratios (Matriz Financiera y Asesoría Financiera, iguales entre sí). En los 25 que
 *   operaron ese día se ve igual en el precio.
 * - Los splits sueltos, de Yahoo Finance, que los informa para el papel de BYMA. De AVGO, ORLY, SHOP, XLB, XLK y XLY no hay
 *   precios de esos días para contrastarlos; en todos los que sí hay, coincide.
 *
 * Cada uno se contrastó con precio en EE.UU. × CCL ÷ precio en BYMA, tres meses antes y tres después, o con el ratio
 * oficial de hoy (`ratios-cedears.ts`). Con la tabla aplicada, esa cuenta queda pareja desde fines de 2020 en 311 de los 314
 * CEDEARs con historia; los otros tres son DD y GE (se escindieron: no cambia la cantidad) y HWM (el listado de ratios
 * quedó viejo: el 23/10/2026 pasó de $ 345.425 a $ 5.920). Los repartos de menos de 1,5 por 1 no están. Un papel que cambió de código figura con los dos.
 */
export const DIVISIONES_AL = "2026-12-31";

export const DIVISIONES_CEDEARS: Record<string, [fecha: string, relacion: string][]> = {
  AAPL: [["2020-08-31", "4:1"], ["2024-01-24", "2:1"]],
  ABT: [["2020-10-22", "2:1"]],
  ADBE: [["2020-10-22", "2:1"], ["2024-01-24", "2:1"]],
  ADGO: [["2024-01-24", "2:1"]],
  ADI: [["2022-11-17", "5:1"]],
  ADP: [["2020-10-22", "3:1"]],
  AEM: [["2024-01-24", "2:1"]],
  AMD: [["2022-11-17", "20:1"]],
  AMGN: [["2020-10-22", "2:1"], ["2024-01-24", "3:1"]],
  AMZN: [["2020-10-22", "2:1"], ["2022-06-06", "20:1"]],
  ASR: [["2022-11-17", "10:1"]],
  AVY: [["2022-11-17", "6:1"]],
  AVGO: [["2024-07-15", "10:1"]],
  AXP: [["2022-11-17", "3:1"]],
  BA: [["2020-10-22", "2:1"], ["2024-01-24", "4:1"]],
  B: [["2024-01-24", "2:1"]],
  BAC: [["2024-01-24", "2:1"]],
  BHP: [["2020-10-22", "2:1"]],
  BIOX: [["2024-01-24", "2:1"]],
  BKNG: [["2026-04-06", "25:1"]],
  BMY: [["2020-10-22", "3:1"]],
  CAR: [["2022-11-17", "26:1"]],
  CAT: [["2022-11-17", "4:1"]],
  COST: [["2020-10-22", "3:1"], ["2022-11-17", "4:1"]],
  CRM: [["2022-11-17", "3:1"]],
  CRWD: [["2026-07-02", "4:1"]],
  CVX: [["2024-01-24", "2:1"]],
  DD: [["2026-06-24", "1:3"]],
  DE: [["2020-10-22", "5:1"], ["2022-11-17", "4:1"]],
  DIS: [["2022-11-17", "3:1"]],
  DISN: [["2022-11-17", "3:1"]],
  EBAY: [["2020-10-22", "2:1"]],
  ETHA: [["2026-10-07", "1:3"]],
  FCX: [["2022-11-17", "3:1"]],
  FDX: [["2020-10-22", "5:1"]],
  FMX: [["2022-11-17", "3:1"]],
  FSLR: [["2024-01-24", "6:1"]],
  GE: [["2021-08-02", "1:8"], ["2022-11-17", "8:1"]],
  GLOB: [["2022-11-17", "3:1"]],
  GOLD: [["2024-01-24", "2:1"]],
  GOOGL: [["2020-10-22", "2:1"], ["2022-07-18", "20:1"]],
  HD: [["2020-10-22", "2:1"], ["2022-11-17", "4:1"]],
  HDB: [["2025-09-08", "2:1"]],
  HON: [["2020-10-22", "2:1"]],
  HSY: [["2022-11-17", "7:1"]],
  HUT: [["2026-05-29", "25:1"]],
  HWM: [["2026-10-21", "52:1"]],
  IBM: [["2024-01-24", "3:1"]],
  IFF: [["2022-11-17", "6:1"]],
  ITA: [["2026-11-05", "3:1"]],
  JD: [["2024-01-24", "2:1"]],
  JNJ: [["2022-11-17", "3:1"]],
  JPM: [["2024-01-24", "3:1"]],
  KMB: [["2020-10-22", "2:1"]],
  LLY: [["2020-10-22", "2:1"], ["2024-01-24", "7:1"]],
  LMT: [["2020-10-22", "20:1"]],
  MCD: [["2020-10-22", "2:1"], ["2022-11-17", "3:1"]],
  MDT: [["2020-10-22", "2:1"]],
  MELI: [["2020-10-22", "30:1"], ["2024-01-24", "2:1"]],
  META: [["2022-11-17", "3:1"]],
  MMC: [["2022-11-17", "15:4"]],
  MMM: [["2024-01-24", "2:1"]],
  MRSH: [["2022-11-17", "15:4"]],
  MSFT: [["2020-10-22", "2:1"], ["2022-11-17", "3:1"]],
  MSI: [["2022-11-17", "4:1"]],
  MSTR: [["2024-08-08", "10:1"]],
  NEM: [["2020-10-22", "3:1"]],
  NFLX: [["2024-01-24", "3:1"], ["2025-11-17", "10:1"]],
  NKE: [["2022-11-17", "4:1"]],
  NOW: [["2025-12-18", "5:1"]],
  NUE: [["2022-11-17", "8:1"]],
  NVDA: [["2020-10-22", "2:1"], ["2021-07-20", "4:1"], ["2024-06-10", "10:1"]],
  ORLY: [["2025-06-10", "15:1"]],
  PAC: [["2022-11-17", "8:1"]],
  PANW: [["2022-09-14", "3:1"], ["2024-12-16", "2:1"]],
  PEP: [["2020-10-22", "3:1"], ["2024-01-24", "3:1"]],
  PFE: [["2024-01-24", "2:1"]],
  PG: [["2024-01-24", "3:1"]],
  PYPL: [["2020-10-22", "2:1"]],
  RIO: [["2024-01-24", "2:1"]],
  SAP: [["2020-10-22", "2:1"]],
  SBS: [["2026-05-07", "5:1"]],
  SBSP3: [["2026-05-07", "5:1"]],
  SBUX: [["2020-10-22", "4:1"], ["2024-01-24", "3:1"]],
  SHOP: [["2022-06-29", "10:1"]],
  SNDK: [["2026-11-20", "8:1"]],
  SONY: [["2020-10-22", "2:1"], ["2024-01-24", "2:1"], ["2024-10-09", "5:1"]],
  SPCE: [["2024-06-17", "1:20"]],
  SPY: [["2026-05-29", "3:1"]],
  SYY: [["2022-11-17", "4:1"]],
  TGT: [["2022-11-17", "6:1"]],
  TM: [["2024-01-24", "3:1"]],
  TMO: [["2020-10-22", "2:1"]],
  TQQQ: [["2025-11-20", "2:1"]],
  TSLA: [["2020-08-31", "5:1"], ["2022-08-25", "3:1"]],
  TSM: [["2022-11-17", "27:1"]],
  TXR: [["2024-01-24", "2:1"]],
  USB: [["2022-11-17", "5:1"]],
  V: [["2022-11-17", "3:1"]],
  VIST: [["2022-11-17", "5:1"], ["2024-01-24", "3:1"]],
  VZ: [["2024-01-24", "2:1"]],
  WMT: [["2020-10-22", "2:1"], ["2024-01-24", "3:1"], ["2024-02-26", "3:1"]],
  XLB: [["2025-12-05", "2:1"]],
  XLE: [["2025-12-05", "2:1"]],
  XLK: [["2025-12-05", "2:1"]],
  XLU: [["2025-12-05", "2:1"]],
  XLY: [["2025-12-05", "2:1"]],
  XOM: [["2024-01-24", "2:1"]],
};

export const DIVISIONES_ACCIONES: Record<string, [fecha: string, relacion: string][]> = {
  BYMA: [["2022-07-07", "10:1"], ["2024-05-10", "5:1"], ["2025-05-26", "2:1"]],
  COME: [["2025-08-13", "2.2443:1"]],
  ECOG: [["2025-08-19", "10:1"]],
  FERR: [["2022-02-11", "1.773408:1"], ["2024-11-28", "4.88:1"]],
  MIRG: [["2026-08-03", "10:1"]],
  MORI: [["2025-09-05", "7.094664:1"]],
  SEMI: [["2023-11-15", "3.089864:1"], ["2024-12-17", "4.227257:1"]],
  YPFD: [["2026-08-03", "10:1"]],
};
