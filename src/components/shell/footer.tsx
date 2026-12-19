import Link from "next/link";
import type { ReactNode } from "react";
import { BotonContacto } from "@/components/modules/contacto/boton";
import { navSecundaria, site, type NavItem } from "@/config/site";
import { FUENTES } from "@/lib/data/types";
import { Wordmark } from "./wordmark";

/** Las fuentes de datos, en un solo lugar (desde el 18/11/2026 no se escriben en cada pantalla). */
const FUENTES_PIE = [FUENTES.dolarapi, FUENTES.argentinadatos, FUENTES.bcra, FUENTES.cnv, FUENTES.finanzas, FUENTES.byma, FUENTES.data912, FUENTES.criptoya, FUENTES.comparadolar, FUENTES.binance, FUENTES.sec, FUENTES.yahoo, FUENTES.nasdaq, FUENTES.indec, FUENTES.fed].map((f) => ({ nombre: f.name, url: f.url }));

function IconoInstagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </svg>
  );
}

/** Las redes con usuario en `site.redes`. Para sumar otra (X, TikTok): su usuario en `site.ts` y una línea acá, con su ícono. */
const REDES = [{ red: "Instagram", usuario: site.redes.instagram, url: `https://www.instagram.com/${site.redes.instagram}/`, Icono: IconoInstagram }].filter((r) => r.usuario);

/**
 * Las páginas que más se buscan, con el nombre con el que se las busca: es el único lugar desde donde todo el sitio
 * enlaza a todas (docs/seo-posicionamiento.md, "Enlaces internos").
 */
const DOLAR_Y_MERCADOS: NavItem[] = [
  { href: "/dolar", label: "Dólar hoy" },
  { href: "/dolar/comprar", label: "Dónde comprar dólares" },
  { href: "/dolar/conversor", label: "Pesos a dólares" },
  { href: "/mercados", label: "CEDEARs" },
  { href: "/mercados/bonos", label: "Bonos en dólares" },
  { href: "/mercados/bonos/pagos", label: "Pagos de los bonos" },
  { href: "/mercados/cripto", label: "Criptomonedas" },
  { href: "/noticias", label: "Noticias" },
];
const PESOS: NavItem[] = [
  { href: "/pesos/billeteras", label: "Billeteras virtuales" },
  { href: "/pesos/plazo-fijo", label: "Tasas de plazo fijo" },
  { href: "/pesos/lecaps", label: "LECAPs" },
  { href: "/pesos/caucion", label: "Caución" },
  { href: "/pesos/fci", label: "Fondos money market" },
  { href: "/pesos/simulador", label: "Simulador de inversiones" },
];
const CALCULADORAS: NavItem[] = [
  { href: "/calculadoras/inflacion", label: "Calculadora de inflación" },
  { href: "/calculadoras/plazo-fijo", label: "Calculadora de plazo fijo" },
  { href: "/calculadoras/tasas", label: "TNA, TEA y TEM" },
  { href: "/calculadoras/interes-compuesto", label: "Interés compuesto" },
  { href: "/calculadoras/metas", label: "Metas de ahorro" },
  { href: "/calculadoras", label: "Todas las calculadoras" },
];

/** Footer con el disclaimer siempre visible y las fuentes de los datos. */
export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-bg-raised pb-[calc(84px+env(safe-area-inset-bottom))] lg:mt-32 lg:pb-0">
      <div className="contenedor grid gap-10 py-12 lg:grid-cols-12 lg:py-16">
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Wordmark />
          <p className="max-w-sm text-chico text-text-2">
            Comparadores neutrales del dólar, las tasas y los instrumentos argentinos, con tu cartera contra la inflación. El orden de los rankings nunca depende de acuerdos comerciales.
          </p>
          {REDES.length > 0 && (
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {REDES.map(({ red, usuario, url, Icono }) => (
                <li key={red}>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${site.name} en ${red}: @${usuario}`} className="inline-flex items-center gap-2 text-chico text-text-2 transition-colors hover:text-text">
                    <Icono className="size-[18px]" />@{usuario}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label="Secciones" className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8 lg:gap-10">
          <ListaLinks titulo="Dólar y mercados" items={DOLAR_Y_MERCADOS} />
          <ListaLinks titulo="Tus pesos" items={PESOS} />
          <ListaLinks titulo="Calculadoras" items={CALCULADORAS} />
          <ListaLinks titulo={site.name} items={[...navSecundaria, { href: "/legal#afiliados", label: "Aviso de afiliados" }]} extra={<BotonContacto className={CLASE_LINK} />} />
        </nav>
      </div>
      <div className="contenedor flex flex-col gap-3 border-t border-border py-6 text-micro lg:flex-row lg:items-start lg:justify-between">
        <p className="max-w-3xl leading-[18px]">
          {site.name} no es un asesor financiero y nada de lo que ves acá es una recomendación de inversión. Mostramos comparaciones con la cuenta a la vista, a partir de datos públicos que
          pueden tener demoras o errores. Verificá las condiciones con cada entidad antes de operar.
        </p>
        <p className="max-w-md shrink-0 leading-[18px] lg:text-right">
          Datos de{" "}
          {FUENTES_PIE.map((f, i) => (
            <span key={f.nombre}>
              {i > 0 && (i === FUENTES_PIE.length - 1 ? " y " : ", ")}
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text-2">
                {f.nombre}
              </a>
            </span>
          ))}
          . Descripciones de empresas de{" "}
          <a href="https://es.wikipedia.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text-2">
            Wikipedia
          </a>{" "}
          (CC BY-SA 4.0) y Wikidata. Balances de empresas:{" "}
          <a href="https://www.sec.gov/edgar" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text-2">
            SEC EDGAR
          </a>
          . Cómo calculamos cada número:{" "}
          <Link href="/metodologia" className="underline underline-offset-2 hover:text-text-2">
            Metodología
          </Link>
          .
          <br />
          Gráficos de precio con{" "}
          <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text-2">
            TradingView Lightweight Charts
          </a>
        </p>
      </div>
    </footer>
  );
}

const CLASE_LINK = "text-chico text-text-2 transition-colors hover:text-text";

/** `extra`: un último renglón que no es un link (Contacto abre el formulario, sin salir de la página). */
function ListaLinks({ titulo, items, extra }: { titulo: string; items: { href: string; label: string }[]; extra?: ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-label">{titulo}</p>
      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.href}>
            {/* Sin precarga: son muchas y están en todas las páginas; bajarlas por las dudas gasta datos del celular y del plan. */}
            <Link href={i.href} prefetch={false} className={CLASE_LINK}>
              {i.label}
            </Link>
          </li>
        ))}
        {extra && <li>{extra}</li>}
      </ul>
    </div>
  );
}
