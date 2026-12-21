/**
 * Cómo encontrar los balances de un activo de BYMA en la SEC (verificado el 18/11/2026 contra company_tickers.json).
 */

/** Acciones argentinas con ADR en Nueva York: presentan sus balances ante la SEC con el ticker del ADR. */
export const ADR_DE_ACCION: Record<string, string> = {
  GGAL: "GGAL",
  YPFD: "YPF",
  PAMP: "PAM",
  BMA: "BMA",
  BBAR: "BBAR",
  SUPV: "SUPV",
  CEPU: "CEPU",
  TGSU2: "TGS",
  TECO2: "TEO",
  LOMA: "LOMA",
  EDN: "EDN",
  CRES: "CRESY",
  IRSA: "IRS",
};

/**
 * CEDEARs cuyo ticker en BYMA no es el de Estados Unidos (el resto coincide). Con el de BYMA se traen los datos de otra
 * empresa: TEN es Tenaris acá y una naviera allá. Las clases van con guion, como las escriben la SEC y Yahoo.
 * Verificado el 16/12/2026 con los del listado de BYMA que cotizan en EE.UU.: precio en pesos × ratio ÷ precio allá da el
 * mismo dólar en todos.
 */
export const TICKER_EEUU_DE_CEDEAR: Record<string, string> = {
  ADGO: "AGRO",
  "AKO.B": "AKO-B",
  "BA.C": "BAC",
  BBV: "BBVA",
  BNG: "BG",
  BRKB: "BRK-B",
  "BRK.B": "BRK-B",
  DISN: "DIS",
  KOFM: "KOF",
  NOKA: "NOK",
  PKS: "PKX",
  TEN: "TS",
  TRVV: "TRV",
  TXR: "TX",
  WBO: "WB",
  XROX: "XRX",
};
