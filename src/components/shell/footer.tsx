import Link from "next/link";
import type { ReactNode } from "react";
import { BotonContacto, BotonTramite } from "@/components/modules/contacto/boton";
import { PRO_ACTIVO } from "@/config/pro";
import { navPrincipal, navSecundaria, site } from "@/config/site";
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

function IconoX({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

/** Las redes con usuario en `site.redes`. Para sumar otra (TikTok, por ejemplo): su usuario en `site.ts` y una línea acá, con su ícono. */
const REDES = [
  { red: "Instagram", usuario: site.redes.instagram, url: `https://www.instagram.com/${site.redes.instagram}/`, Icono: IconoInstagram, tamano: "size-[18px]" },
  // La X es un glifo lleno: un poco más chica, para que pese lo mismo que el ícono de línea de Instagram.
  { red: "X", usuario: site.redes.x, url: `https://x.com/${site.redes.x}`, Icono: IconoX, tamano: "size-[15px]" },
].filter((r) => r.usuario);

/** Footer con el disclaimer siempre visible y las fuentes de los datos. */
export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-bg-raised pb-[calc(84px+env(safe-area-inset-bottom))] lg:mt-32 lg:pb-0">
      <div className="contenedor grid gap-10 py-12 lg:grid-cols-12 lg:py-16">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Wordmark />
          <p className="max-w-sm text-chico text-text-2">
            Comparadores neutrales del dólar, las tasas y los instrumentos argentinos, con tu cartera contra la inflación. El orden de los rankings nunca depende de acuerdos comerciales.
          </p>
          {REDES.length > 0 && (
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {REDES.map(({ red, usuario, url, Icono, tamano }) => (
                <li key={red}>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${site.name} en ${red}: @${usuario}`} className="inline-flex items-center gap-2 text-chico text-text-2 transition-colors hover:text-text">
                    <Icono className={tamano} />@{usuario}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {/* Los pide Defensa del Consumidor a quien cobra un servicio: a la vista en todas las páginas y con estos nombres. */}
          {PRO_ACTIVO && (
            <div className="flex flex-wrap gap-2">
              <BotonTramite tramite="arrepentimiento" className={CLASE_TRAMITE} />
              <BotonTramite tramite="baja" className={CLASE_TRAMITE} />
            </div>
          )}
        </div>
        <nav aria-label="Secciones" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
          <ListaLinks titulo="Mercado" items={navPrincipal.slice(1)} />
          <ListaLinks titulo="Tus herramientas" items={[{ href: "/calculadoras/metas", label: "Mis metas" }, ...navSecundaria.slice(0, 3)]} />
          <ListaLinks titulo="Confianza" items={CONFIANZA} extra={<BotonContacto className={CLASE_LINK} />} />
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
const CLASE_TRAMITE = "inline-flex h-10 items-center rounded-full border border-border-strong px-4 text-[14px] text-text-2 transition-colors hover:text-text";

const CONFIANZA = [
  { href: "/metodologia", label: "Metodología" },
  { href: "/legal#terminos", label: "Términos" },
  { href: "/legal#privacidad", label: "Privacidad" },
  { href: "/legal#afiliados", label: "Aviso de afiliados" },
];

/** `extra`: un último renglón que no es un link (Contacto abre el formulario, sin salir de la página). */
function ListaLinks({ titulo, items, extra }: { titulo: string; items: { href: string; label: string }[]; extra?: ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-label">{titulo}</p>
      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className={CLASE_LINK}>
              {i.label}
            </Link>
          </li>
        ))}
        {extra && <li>{extra}</li>}
      </ul>
    </div>
  );
}
