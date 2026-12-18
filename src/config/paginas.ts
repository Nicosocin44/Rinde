/**
 * Las páginas de cada sección, para que cada una tenga su propio título principal (h1) y le diga a Google dónde está.
 * Antes las 11 de Mercados tenían el mismo h1 ("Mercados") y los buscadores no podían distinguirlas por él.
 *
 * `h1` es lo que completa el título de la sección en esa página: "Dólar hoy" + ": dónde comprar". No se ve, porque ya lo
 * dice la solapa marcada; lo leen los lectores de pantalla y los buscadores. Si es null, la página muestra su propio
 * título (por ejemplo, "¿Cuánto valen hoy mis pesos de antes?") y el h1 es ese.
 */
export type PaginaDeSeccion = { nombre: string; h1: string | null };
export type Seccion = { nombre: string; href: string; paginas: Record<string, PaginaDeSeccion> };

export const SECCION_DOLAR: Seccion = {
  nombre: "Dólar",
  href: "/dolar",
  paginas: {
    "/dolar": { nombre: "Cotizaciones", h1: "MEP, blue, oficial, CCL y cripto" },
    "/dolar/comprar": { nombre: "Dónde comprar", h1: "dónde comprar" },
    "/dolar/historico": { nombre: "Histórico y brecha", h1: "histórico y brecha" },
    "/dolar/conversor": { nombre: "Conversor", h1: "conversor de pesos a dólares" },
  },
};

export const SECCION_PESOS: Seccion = {
  nombre: "Pesos",
  href: "/pesos/billeteras",
  paginas: {
    "/pesos/billeteras": { nombre: "Billeteras", h1: "billeteras virtuales y cuentas remuneradas" },
    "/pesos/plazo-fijo": { nombre: "Plazo fijo", h1: "tasas de plazo fijo por banco" },
    "/pesos/fci": { nombre: "Fondos", h1: "fondos money market" },
    "/pesos/caucion": { nombre: "Caución", h1: "tasas de caución por plazo" },
    "/pesos/lecaps": { nombre: "LECAPs", h1: "tasas de las LECAPs y BONCAPs" },
    "/pesos/simulador": { nombre: "Simulador", h1: "simulador de inversiones" },
  },
};

export const SECCION_MERCADOS: Seccion = {
  nombre: "Mercados",
  href: "/mercados",
  paginas: {
    "/mercados": { nombre: "CEDEARs", h1: "precios de los CEDEARs" },
    "/mercados/acciones": { nombre: "Acciones", h1: "acciones argentinas" },
    "/mercados/bonos": { nombre: "Bonos", h1: "bonos en dólares y obligaciones negociables" },
    "/mercados/bonos/pagos": { nombre: "Pagos de los bonos", h1: null },
    "/mercados/cripto": { nombre: "Cripto", h1: "criptomonedas en pesos y dólares" },
    "/mercados/opciones": { nombre: "Opciones", h1: "opciones de GGAL" },
    "/mercados/opciones/tasas": { nombre: "Tasas con opciones", h1: "tasas en pesos con opciones de GGAL" },
    "/mercados/opciones/estrategias": { nombre: "Estrategias con opciones", h1: "calculadora de estrategias con opciones" },
    "/mercados/inversores": { nombre: "Inversores", h1: "las carteras de los grandes inversores" },
    "/mercados/comparar": { nombre: "Comparar activos", h1: null },
    "/mercados/brokers": { nombre: "Comisiones de los brokers", h1: null },
  },
};

export const SECCION_CALCULADORAS: Seccion = {
  nombre: "Calculadoras",
  href: "/calculadoras",
  paginas: {
    "/calculadoras": { nombre: "Calculadoras", h1: "ahorro, inversión, inflación y tasas" },
    "/calculadoras/interes-compuesto": { nombre: "Interés compuesto", h1: null },
    "/calculadoras/que-hubiera-pasado": { nombre: "¿Qué hubiera pasado?", h1: null },
    "/calculadoras/jubilacion": { nombre: "Jubilación", h1: null },
    "/calculadoras/plazo-fijo": { nombre: "Plazo fijo", h1: null },
    "/calculadoras/plazo-fijo-dolares": { nombre: "Plazo fijo en dólares", h1: null },
    "/calculadoras/plazo-fijo-uva": { nombre: "Plazo fijo UVA", h1: null },
    "/calculadoras/tasas": { nombre: "Conversor de tasas", h1: null },
    "/calculadoras/inflacion": { nombre: "Inflación", h1: null },
    "/calculadoras/metas": { nombre: "Metas de ahorro", h1: null },
  },
};

export const SECCIONES = [SECCION_DOLAR, SECCION_PESOS, SECCION_MERCADOS, SECCION_CALCULADORAS];
