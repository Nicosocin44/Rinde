/**
 * El nombre del producto vive SOLO acá. "Rinde" es provisorio: para cambiarlo, editá `name`
 * (y, si cambia el dominio, `NEXT_PUBLIC_SITE_URL` en las variables de entorno).
 */
export const site = {
  name: "Rinde",
  tagline: "Tu plata, clara.",
  description:
    "El dólar hoy y dónde conviene comprarlo, las tasas en pesos, LECAPs, bonos y CEDEARs, con tu cartera real contra la inflación.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "es-AR",
  contacto: "info@donderinde.com.ar",
  /**
   * Quién responde por el sitio y por los datos: la Ley 25.326 (art. 6) y la 24.240 (art. 10) piden nombre y domicilio.
   * Lo tienen que completar los fundadores. Mientras sea `null`, Legal no lo muestra.
   */
  responsable: null as { nombre: string; cuit: string; domicilio: string } | null,
  /** El usuario de cada red, sin la @. Las que tienen usuario aparecen en el pie. */
  redes: {
    x: "donderinde",
    instagram: "donde.rinde",
  },
} as const;

/** `seccion`: de qué sección es el botón, si lleva a una página de adentro (para marcarlo en toda la sección). */
export type NavItem = { href: string; label: string; seccion?: string };

export const navPrincipal: NavItem[] = [
  { href: "/", label: "Inicio" },
  { href: "/dolar", label: "Dólar" },
  // Directo a Billeteras: /pesos redirige ahí, y un link propio no tiene por qué pasar por una redirección.
  { href: "/pesos/billeteras", label: "Pesos", seccion: "/pesos" },
  { href: "/mercados", label: "Mercados" },
  { href: "/calculadoras", label: "Calculadoras" },
];

export const navSecundaria: NavItem[] = [
  { href: "/cartera", label: "Mi cartera" },
  { href: "/alertas", label: "Alertas" },
  { href: "/aprender", label: "Aprender" },
  { href: "/metodologia", label: "Metodología" },
  { href: "/legal", label: "Legal" },
];
