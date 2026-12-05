import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { hoyAR } from "@/lib/calculos";
import { obtenerPesos } from "@/lib/data";
import { fichasDelSitio } from "@/lib/fichas-del-sitio";
import { inversores } from "@/lib/inversores/datos";

const RUTAS = [
  "/",
  "/dolar",
  "/dolar/comprar",
  "/dolar/historico",
  "/dolar/conversor",
  "/pesos",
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
  const pesos = await obtenerPesos().catch(() => null);
  const letrasDelDia = pesos?.ok ? pesos.data.curva.letras : [];
  const fichas = fichasDelSitio(hoyAR(), letrasDelDia).map((t) => `/activo/${t}`);
  return [...RUTAS, ...inversores().map((i) => `/mercados/inversores/${i.slug}`), ...fichas].map((r) => ({
    url: `${site.url}${r}`,
    changeFrequency: r.startsWith("/dolar") || r === "/" ? "hourly" : "daily",
    priority: r === "/" ? 1 : r.startsWith("/activo/") ? 0.6 : 0.7,
  }));
}
