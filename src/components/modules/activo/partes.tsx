import Link from "next/link";
import type { ReactNode } from "react";
import { Delta } from "@/components/ui/delta";
import { ProviderMark } from "@/components/ui/provider-mark";
import type { Rendimientos } from "@/lib/calculos";
import { MEDIOS } from "@/lib/data/adapters/medios";
import { fechaCorta, hora } from "@/lib/format";
import type { Noticia } from "@/lib/noticias";
import { Etiqueta } from "@/components/ui/concepto";
import { DatosEstructurados } from "@/components/ui/datos-estructurados";
import { site } from "@/config/site";

/**
 * Piezas compartidas por todas las fichas (CEDEAR, acción, bono, letra, cripto): datos clave, tabla de rendimiento,
 * noticias, descripción y la lista de parecidos. Sin estado: se dibujan en el servidor.
 */

export type Dato = { etiqueta: string; valor: ReactNode; ayuda?: string };

/** Lista de datos clave: etiqueta a la izquierda (con una línea de ayuda), cifra a la derecha. */
export function DatosClave({ datos, titulo = "Datos clave" }: { datos: Dato[]; titulo?: string }) {
  return (
    <section aria-labelledby="datos-clave" className="flex flex-col">
      <h2 id="datos-clave" className="mb-2 text-label">
        {titulo}
      </h2>
      <dl className="border-t border-border">
        {datos.map((d) => (
          <div key={d.etiqueta} className="flex items-baseline justify-between gap-4 border-b border-border py-3">
            <dt className="text-chico text-text-2">
              <Etiqueta texto={d.etiqueta} />
              {d.ayuda && <span className="block text-micro text-text-3">{d.ayuda}</span>}
            </dt>
            <dd className="tabular shrink-0 text-right text-[15px] font-medium">{d.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** "En 2026" (desde el último cierre de 2025): no "en el año", que el gráfico usa para los últimos 12 meses. */
const etiquetas = (anio: string): [keyof Rendimientos, string][] => [
  ["semana", "1 semana"],
  ["mes", "1 mes"],
  ["tresMeses", "3 meses"],
  ["enElAnio", `En ${anio}`],
  ["unAnio", "1 año"],
  ["cincoAnios", "5 años"],
];

/**
 * Rendimiento por período, una fila por moneda. Un período sin dato en ninguna fila no se muestra (por ejemplo, 5 años
 * de una stablecoin, que solo tiene historia desde 2023); si no hay ninguno, no hay tabla.
 */
export function TablaRendimiento({ filas, anio, nota }: { filas: [string, Rendimientos][]; anio: string; nota: ReactNode }) {
  const columnas = etiquetas(anio).filter(([k]) => filas.some(([, valores]) => valores[k] !== null));
  if (columnas.length === 0) return null;
  return (
    <section aria-labelledby="rendimiento" className="mt-12 lg:mt-16">
      <h2 id="rendimiento" className="mb-4 text-h3">
        Rendimiento
      </h2>
      {/* En el celular, dada vuelta: una fila por período y una columna por moneda (son una o dos), para que entre sin
          deslizar de costado (DISENO.md §12). */}
      <table className="w-full text-[15px] md:hidden">
        <thead>
          <tr className="text-micro text-text-3">
            <th className="pb-2 font-normal" />
            {filas.map(([fila]) => (
              <th key={fila} className="pb-2 pl-3 text-right align-bottom font-normal">
                {fila}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columnas.map(([k, e]) => (
            <tr key={k} className="border-t border-border">
              <th scope="row" className="py-3 pr-3 text-left text-chico font-normal text-text-2">
                {e}
              </th>
              {filas.map(([fila, valores]) => (
                <td key={fila} className="tabular py-3 pl-3 text-right">
                  {valores[k] === null ? <span className="text-text-3">—</span> : <Delta valor={valores[k]} en="tabla" />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full min-w-[560px] text-[15px]">
          <thead>
            <tr className="text-left text-micro text-text-3">
              <th className="pb-2 font-normal" />
              {columnas.map(([, e]) => (
                <th key={e} className="pb-2 text-right font-normal">
                  {e}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(([fila, valores]) => (
              <tr key={fila} className="border-t border-border">
                <th scope="row" className="py-3 pr-3 text-left text-chico font-normal text-text-2">
                  {fila}
                </th>
                {columnas.map(([k]) => (
                  <td key={k} className="tabular py-3 text-right">
                    {valores[k] === null ? <span className="text-text-3">—</span> : <Delta valor={valores[k]} en="tabla" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 max-w-2xl text-micro text-text-3">{nota}</p>
    </section>
  );
}

/** Noticias del activo (o de su mercado), con el medio, la hora y el link a la nota. */
/**
 * Noticias de un activo: primero las que hablan de él (de nuestros medios y de Google Noticias, en castellano y en
 * inglés) y, si son pocas, las del mercado que lo mueve, en un bloque aparte ("Lo que lo afecta").
 */
export function NoticiasActivo({ titulo, noticias, vacio }: { titulo: string; noticias: Noticia[]; vacio: string }) {
  const directas = noticias.filter((n) => !n.indirecta);
  const indirectas = noticias.filter((n) => n.indirecta);
  return (
    <section aria-labelledby="noticias-activo" className="flex min-w-0 flex-col">
      <h2 id="noticias-activo" className="mb-4 text-h3">
        {titulo}
      </h2>
      {noticias.length === 0 ? (
        <p className="border-t border-border py-5 text-chico text-text-2">
          {vacio}{" "}
          <Link href="/noticias" className="underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-text">
            Ver todas las noticias
          </Link>
        </p>
      ) : (
        <>
          {directas.length > 0 && <ListaNoticias noticias={directas} />}
          {indirectas.length > 0 && (
            <>
              <h3 className="mt-6 mb-1 text-label">{directas.length > 0 ? "Y lo que lo afecta" : "Lo que lo afecta"}</h3>
              <p className="mb-2 text-micro text-text-3">{directas.length > 0 ? "Pocas noticias lo nombran: estas son del mercado que lo mueve." : "Ninguna noticia lo nombra estos días: estas son del mercado que lo mueve."}</p>
              <ListaNoticias noticias={indirectas} />
            </>
          )}
        </>
      )}
    </section>
  );
}

function ListaNoticias({ noticias }: { noticias: Noticia[] }) {
  const nombreMedio = (n: Noticia) => MEDIOS.find((m) => m.id === n.medioId)?.nombre ?? n.fuente ?? n.medioId;
  return (
    <ol>
      {noticias.map((n) => (
        <li key={n.id} className="flex flex-col gap-1.5 border-t border-border py-4">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-text-2">
            <ProviderMark medio={n.medioId} sigla={nombreMedio(n).slice(0, 2).toUpperCase()} tamano={20} className="rounded-[6px]" />
            <span className="font-semibold text-text">{nombreMedio(n)}</span>
            <span className="tabular">
              {fechaCorta(n.fecha)}, {hora(n.fecha)}
            </span>
            {n.idioma === "en" && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-text-2">En inglés</span>}
            {n.tambienEn.length > 0 && <span>· también en {n.tambienEn.length === 1 ? "otro medio" : `${n.tambienEn.length} medios`}</span>}
          </p>
          <a
            href={n.url}
            target="_blank"
            rel="noopener noreferrer"
            lang={n.idioma === "en" ? "en" : undefined}
            className="font-display text-[18px] leading-[1.25] font-bold tracking-[-0.015em] text-pretty hover:underline hover:underline-offset-4"
          >
            {n.titulo}
          </a>
          {n.resumen && <p className="line-clamp-2 text-chico text-text-2">{n.resumen}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Descripción del activo: texto (de Wikipedia o propio; la atribución está en el pie del sitio) y una grilla de datos fijos. */
export function AcercaDe({ titulo, texto, datos }: { titulo: string; texto: ReactNode | null; datos: [string, ReactNode][] }) {
  return (
    <section aria-labelledby="acerca" className="flex flex-col">
      <h2 id="acerca" className="mb-4 text-h3">
        {titulo}
      </h2>
      <div className="border-t border-border pt-4">
        {texto ? <div className="flex flex-col gap-3 text-[15px] leading-[24px] text-text-2 text-pretty">{texto}</div> : <p className="text-chico text-text-3">Todavía no tenemos una descripción de este activo.</p>}
        <dl className="mt-4 grid grid-cols-2 gap-4 text-chico">
          {datos.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-text-3">{k}</dt>
              <dd className="font-medium break-words">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export type Parecido = { ticker: string; nombre: string | null; valor: ReactNode; detalle?: ReactNode; logo?: boolean };

/** Otros activos para comparar, cada uno con link a su ficha. */
export function Parecidos({ titulo, items }: { titulo: string; items: Parecido[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="parecidos" className="mt-12 lg:mt-16">
      <h2 id="parecidos" className="mb-4 text-h3">
        {titulo}
      </h2>
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <li key={p.ticker} className="border-t border-border">
            <Link href={`/activo/${encodeURIComponent(p.ticker)}`} className="presionable flex items-center gap-3 py-3 hover:bg-surface-2/60">
              {p.logo !== false && <ProviderMark activo={p.ticker} sigla={p.ticker.slice(0, 2)} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{p.nombre ?? p.ticker}</span>
                <span className="block font-mono text-[12px] text-text-3">{p.ticker}</span>
              </span>
              <span className="text-right">
                <span className="tabular block text-[15px]">{p.valor}</span>
                {p.detalle && <span className="block text-micro">{p.detalle}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Ruta corta arriba del título: "Bonos › AL30". Google la recibe también como dato, para mostrarla en sus resultados. */
export function Ruta({ seccion, href, ticker }: { seccion: string; href: string; ticker: string }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <DatosEstructurados
        datos={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: seccion, item: `${site.url}${href}` },
            { "@type": "ListItem", position: 2, name: ticker, item: `${site.url}/activo/${ticker}` },
          ],
        }}
      />
      <Link href={href} className="underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-text">
        {seccion}
      </Link>
      <span aria-hidden>›</span>
      <span className="font-mono">{ticker}</span>
    </span>
  );
}

export function Aviso() {
  return <p className="mt-4 max-w-2xl text-micro">Es información, no una recomendación de compra o venta. Los rendimientos pasados no garantizan los futuros.</p>;
}
