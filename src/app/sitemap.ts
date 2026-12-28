import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { hoyAR } from "@/lib/calculos";
import { obtenerCotizaciones, obtenerHistoricoDolar, obtenerMercados, obtenerNoticias, obtenerPesos } from "@/lib/data";
import { esCripto } from "@/lib/data/servicios/fichas";
import { fechaDeCambio, type FechasDelMapa } from "@/lib/fechas-del-mapa";
import { fichasDelSitio } from "@/lib/fichas-del-sitio";
import { inversores, ultimo } from "@/lib/inversores/datos";

/** Explícito: si los datos ya están en la memoria del servidor, Next no ve sus vencimientos y dejaría el mapa fijo. */
export const revalidate = 900;

const RUTAS = [
  "/",
  "/dolar",
  "/dolar/comprar",
  "/dolar/historico",
  "/dolar/conversor",
  "/pesos/plazo-fijo",
  "/pesos/billeteras",
  "/pesos/fci",
  "/pesos/caucion",
  "/pesos/lecaps",
  "/pesos/simulador",
  "/mercados/bonos",
  "/mercados",
  "/mercados/acciones",
  "/mercados/cripto",
  "/mercados/opciones",
  "/mercados/opciones/tasas",
  "/mercados/opciones/estrategias",
  "/mercados/comparar",
  "/mercados/brokers",
  "/mercados/inversores",
  "/calculadoras",
  "/calculadoras/interes-compuesto",
  "/calculadoras/que-hubiera-pasado",
  "/calculadoras/jubilacion",
  "/calculadoras/plazo-fijo",
  "/calculadoras/tasas",
  "/calculadoras/inflacion",
  "/calculadoras/metas",
  "/noticias",
  "/cartera",
  "/alertas",
  "/aprender",
  "/metodologia",
  "/legal",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Las letras de la curva de hoy suman las licitaciones nuevas. Si las tasas no responden, quedan las de la tabla.
  // El mapa se rearma con las tasas (cada 15 minutos como mucho): una LECAP que vence sale sola y una nueva entra.
  const [pesos, dolar, historico, mercados, noticias] = await Promise.all([
    obtenerPesos().catch(() => null),
    obtenerCotizaciones().catch(() => null),
    obtenerHistoricoDolar().catch(() => null),
    obtenerMercados().catch(() => null),
    obtenerNoticias().catch(() => null),
  ]);
  const hoy = hoyAR();
  const letrasDelDia = pesos?.ok ? pesos.data.curva.letras : [];
  const fechas: FechasDelMapa = {
    hoy,
    dolar: dolar?.ok ? dolar.asOf : null,
    historico: historico?.ok ? historico.asOf : null,
    rueda: mercados?.ok ? mercados.asOf : null,
    cuentas: pesos?.ok ? pesos.data.estados.cuentas.asOf : null,
    fondos: pesos?.ok ? pesos.data.estados.fondos.asOf : null,
    caucion: pesos?.ok ? pesos.data.estados.cauciones.asOf : null,
    noticias: noticias?.ok ? (noticias.data.noticias[0]?.fecha ?? null) : null,
    inversores: Object.fromEntries(inversores().map((i) => [i.slug, ultimo(i).presentado])),
  };
  const fichas = fichasDelSitio(hoy, letrasDelDia).map((t) => `/activo/${t}`);
  // Google no mira ni la frecuencia ni la prioridad: solo la dirección y la fecha del último cambio, si es verdadera.
  return [...RUTAS, ...inversores().map((i) => `/mercados/inversores/${i.slug}`), ...fichas].map((r) => ({
    url: `${site.url}${r}`,
    lastModified: fechaDeCambio(r, fechas, esCripto),
  }));
}
