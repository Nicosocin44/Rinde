import type { TarifarioBroker } from "@/lib/calculos/comisiones";

/**
 * Comisiones de los brokers, de sus tarifarios oficiales (la fecha en que se leyó cada uno va en `verificado`). Se toma
 * la operación online de una persona humana en el nivel de entrada: lo que paga alguien que recién abre la cuenta.
 * Adcap no publica una tarifa online aparte: de él va el máximo de su tabla general.
 *
 * Revisar cada tanto: los brokers cambian sus tarifarios (y lo informan en su sitio y en la CNV).
 *
 * Derechos de mercado (aparte, iguales en todos los brokers, los cobra BYMA). Según los tarifarios:
 * - acciones y CEDEARs: 0,05 % + IVA (IOL) o 0,070 % (Bull Market);
 * - bonos: 0,01 %;
 * - letras: 0,001 %;
 * - opciones: 0,2 %;
 * - caución: 0,045 % + IVA, prorrateado cada 90 días (IOL; Bull Market suma además 0,045 % de gastos de garantías).
 *
 * Caución colocadora (leída el 26/11/2026): todos la cobran como tasa anual proporcional a los días, con IVA. Las que
 * publican mensual o cada 30/90 días van con su equivalente anual en `tasa` y el texto original en `texto`.
 */
export const TARIFARIOS_BROKERS: TarifarioBroker[] = [
  {
    proveedorId: "cocos",
    plan: "Web o app, persona humana",
    comisiones: {
      acciones: { tasa: 0.0045, iva: true },
      bonos: { tasa: 0.0045, iva: false },
      // Las letras en pesos: 1,5 % anual, prorrateado por los días que le quedan.
      letras: { tasa: 0.015, iva: false, anual: true },
      opciones: { tasa: 0.01, iva: true },
      // Caución colocadora, web/app persona humana: "2,0% TNA"; el tarifario aclara que los precios no incluyen IVA.
      caucion: { tasa: 0.02, iva: true, anual: true },
    },
    custodia: "Sin cargo hasta USD 200.000 en la cuenta",
    nota: "Con el plan Cocos Pro (desde US$ 150 por mes) no cobra comisión en acciones, CEDEARs, bonos ni opciones.",
    fuente: { url: "https://cocos.capital/tarifario", nombre: "Tarifario de Cocos" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "iol",
    plan: "Nivel Gold (hasta $ 7,5 millones operados por mes)",
    comisiones: {
      acciones: { tasa: 0.005, iva: true },
      bonos: { tasa: 0.005, iva: false },
      letras: { tasa: 0.002, iva: false },
      opciones: { tasa: 0.005, iva: true },
      // Caución colocadora en pesos, nivel Gold: 0,15 % mensual ("anual de hasta 1,8 %"), más IVA.
      caucion: { tasa: 0.018, iva: true, anual: true, texto: "0,15 % mensual + IVA" },
    },
    custodia: "Apertura y mantenimiento sin cargo",
    nota: "Baja a 0,3 % si el mes anterior operaste más de $ 7,5 millones y a 0,1 % si fueron más de $ 50 millones.",
    fuente: { url: "https://www.invertironline.com/tarifas", nombre: "Tarifas de IOL" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "balanz",
    plan: "Trading online",
    comisiones: {
      acciones: { tasa: 0.005, iva: true, hasta: true },
      bonos: { tasa: 0.005, iva: false, hasta: true },
      letras: { tasa: 0.001, iva: false, hasta: true },
      opciones: { tasa: 0.005, iva: true, hasta: true },
      // "Caución colocadora y tomadora % con detalle de prorrata (cada 90 días) pesos: Hasta 0.50%" (IVA según corresponda).
      caucion: { tasa: (0.005 * 365) / 90, iva: true, anual: true, hasta: true, texto: "hasta 0,50 % cada 90 días + IVA" },
    },
    custodia: "Apertura y mantenimiento sin cargo",
    nota: "El tarifario publica comisiones máximas (\"hasta\").",
    fuente: { url: "https://balanz.com/comisiones/", nombre: "Tabla de comisiones de Balanz 2026" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "bullmarket",
    plan: "Digital Account (web o app)",
    comisiones: {
      acciones: { tasa: 0.005, iva: true },
      bonos: { tasa: 0.005, iva: false },
      letras: { tasa: 0.0025, iva: false },
      opciones: { tasa: 0.005, iva: true },
      // "Caución – Pase Bursátil: Colocador 0,083% mensual", proporcional al plazo; IVA en todos los aranceles salvo títulos públicos y letras.
      caucion: { tasa: 0.00083 * 12, iva: true, anual: true, texto: "0,083 % mensual + IVA" },
    },
    custodia: "Apertura y mantenimiento sin cargo",
    nota: "Con más volumen, las cuentas Active Trader pagan 0,25 % y 0,10 %.",
    fuente: { url: "https://s3-sa-east-1.amazonaws.com/bmb.s3.webbucket/System/Files/Tarifario.pdf", nombre: "Tabla de aranceles de Bull Market (mayo 2026)" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "ppi",
    plan: "Internet (vigente desde el 1/7/2026)",
    comisiones: {
      acciones: { tasa: 0.006, iva: true },
      bonos: { tasa: 0.006, iva: false },
      letras: { tasa: 0.002, iva: false },
      opciones: { tasa: 0.01, iva: true },
      // "Caución Bursátil Colocadora en Pesos: 2% + IVA anual" (por Internet).
      caucion: { tasa: 0.02, iva: true, anual: true },
    },
    custodia: "Apertura, administración y custodia sin cargo",
    fuente: { url: "https://portfoliopersonal.com/Contenido/comisiones", nombre: "Comisiones de PPI" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "allaria",
    plan: "Autogestión (web, sin asesor)",
    comisiones: {
      acciones: { tasa: 0.005, iva: true, hasta: true },
      bonos: { tasa: 0.0025, iva: false, hasta: true },
      // La tabla no separa las letras: son títulos públicos (Letras del Tesoro), con la misma comisión.
      letras: { tasa: 0.0025, iva: false, hasta: true },
      opciones: { tasa: 0.006, iva: true, hasta: true },
      // "Caución bursátil Colocador hasta 0,20% + IVA (en 30 días proporcional al plazo)".
      caucion: { tasa: (0.002 * 365) / 30, iva: true, anual: true, hasta: true, texto: "hasta 0,20 % cada 30 días + IVA" },
    },
    custodia: "$ 35 + IVA por mes",
    nota: "El tarifario publica comisiones máximas (\"hasta\") y no separa las letras: van como títulos públicos.",
    fuente: { url: "https://allariainversiones.com.ar/doc/ArancelesComisiones.pdf", nombre: "Tabla de aranceles y comisiones de Allaria" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "sbs",
    plan: "Quicktrade (cuenta abierta en la web o la app)",
    comisiones: {
      acciones: { tasa: 0.007, iva: true },
      bonos: { tasa: 0.005, iva: false },
      // Las letras en pesos: 2 % anual, prorrateado por los días que le quedan.
      letras: { tasa: 0.02, iva: false, anual: true },
      opciones: { tasa: 0.007, iva: true },
      // "Caución Colocadora 1,50% anual" (Quicktrade, igual que el máximo), más IVA donde corresponda.
      caucion: { tasa: 0.015, iva: true, anual: true },
    },
    custodia: "Apertura sin cargo; mantenimiento de US$ 3,50 por mes, bonificado",
    nota: "Es la tarifa de quien abre la cuenta solo, en Quicktrade (la plataforma online de SBS); con atención personalizada, hasta 1 %.",
    fuente: { url: "https://www.gruposbs.com/documentos/arancaeles-trading-2026.pdf", nombre: "Tabla de aranceles de SBS Trading 2026" },
    verificado: "2026-11-26",
  },
  {
    proveedorId: "adcap",
    plan: "Tabla general (solo comisiones máximas)",
    comisiones: {
      acciones: { tasa: 0.03, iva: true, hasta: true },
      bonos: { tasa: 0.02, iva: false, hasta: true },
      letras: { tasa: 0.015, iva: false, hasta: true },
      opciones: { tasa: 0.01, iva: true, hasta: true },
      // "Caución Colocador: 8,00% TNA" de arancel máximo, más IVA.
      caucion: { tasa: 0.08, iva: true, anual: true, hasta: true },
    },
    custodia: "Mantenimiento sin arancel en la tabla",
    nota: "Su tabla publica solo comisiones máximas, sin una tarifa aparte para la app: lo que cobra de verdad puede ser bastante menos.",
    fuente: { url: "https://cdn.ad-cap.com.ar/adcap-web/pdf/aranceles-y-comisiones.pdf", nombre: "Aranceles y comisiones de Adcap" },
    verificado: "2026-11-26",
  },
];
