import type { Metadata } from "next";
import { Suspense } from "react";
import { LimiteError } from "@/components/escenas/limite-error";
import { LoQueViene, Titulares } from "@/components/modules/inicio/agenda";
import { CintaCotizaciones } from "@/components/modules/inicio/cinta";
import { ContraQue } from "@/components/modules/inicio/contra-que";
import { armarHistoria } from "@/components/modules/inicio/historia/datos";
import { Movidos } from "@/components/modules/inicio/movidos";
import { Pizarra } from "@/components/modules/inicio/pizarra";
import { Seccion } from "@/components/modules/inicio/seccion";
import { DondeRinde } from "@/components/modules/pesos/donde-rinde";
import { DatosEstructurados } from "@/components/ui/datos-estructurados";
import { ErrorState } from "@/components/ui/estados";
import { SourceNote } from "@/components/ui/frescura";
import { site } from "@/config/site";
import { hoyAR } from "@/lib/calculos";
import { obtenerCotizaciones, obtenerDiasNoHabiles, obtenerMacro, obtenerMercados, obtenerMerval, obtenerNoticias, obtenerPesos } from "@/lib/data";
import { MEDIOS } from "@/lib/data/adapters/medios";
import { mercadoAbierto } from "@/lib/data/freshness";
import { proximosEventos } from "@/lib/data/servicios/inicio";
import { FUENTES } from "@/lib/data/types";
import { masMovidos } from "@/lib/rankings/movidos";
import { mejorDeCadaTipo, mejoresDelDia, paraComparador } from "@/lib/rankings/pesos";

export const revalidate = 60;

/**
 * La dirección del Inicio va escrita: con el "./" general, en Vercel salía "/index" (el nombre interno de esta página) y
 * Google toma el nombre del sitio de la raíz.
 */
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * Inicio: arriba la pizarra (el dólar, las tasas y el mercado en una pantalla) y la cinta de la Bolsa; después la
 * herramienta, lo que se movió hoy, las noticias con lo que viene y la cartera. Cada bloque va en su propio error
 * boundary y, si le falta su dato, no se muestra.
 */
export default async function Inicio() {
  const [cotizaciones, pesosR, macro, mercados, merval, noticias, noHabiles, historia] = await Promise.all([
    obtenerCotizaciones(),
    obtenerPesos(),
    obtenerMacro(),
    obtenerMercados(),
    obtenerMerval().catch(() => null),
    obtenerNoticias(),
    obtenerDiasNoHabiles(),
    armarHistoria(),
  ]);
  const hoy = hoyAR();
  const abierto = mercadoAbierto();
  const opciones = pesosR.ok ? pesosR.data.opciones : [];

  const acciones = mercados.ok ? mercados.data.acciones : [];
  const cedears = mercados.ok ? mercados.data.cedears.map((c) => ({ ticker: c.ticker, nombre: c.nombre, precio: c.precioArs, variacion: c.variacion, volumen: c.volumenArs })) : [];
  const accionesMovidas = masMovidos(acciones, { masOperados: 40 });
  const cedearsMovidos = masMovidos(cedears, { masOperados: 60 });
  const cinta = [...acciones.filter((a) => a.panel === "líder"), ...[...cedears].sort((a, b) => b.volumen - a.volumen).slice(0, 14)].flatMap((a) => (a.variacion === null || a.volumen <= 0 ? [] : [{ ...a, variacion: a.variacion }]));

  const titulares = noticias.ok ? [...noticias.data.noticias].slice(0, 24).sort((a, b) => b.relevancia - a.relevancia).slice(0, 5) : [];
  const eventos = proximosEventos(noHabiles.sinRueda, hoy, 6);

  return (
    <div className="flex flex-col">
      {/* El nombre con el que Google presenta el sitio (hoy muestra "donderinde.com.ar") y quiénes somos. */}
      <DatosEstructurados
        datos={{
          "@graph": [
            { "@type": "WebSite", name: site.name, alternateName: ["Dónde Rinde", "donderinde.com.ar"], url: `${site.url}/`, inLanguage: site.locale },
            { "@type": "Organization", name: site.name, url: `${site.url}/`, logo: `${site.url}/iconos/512`, email: site.contacto, sameAs: [`https://www.instagram.com/${site.redes.instagram}/`, `https://x.com/${site.redes.x}`] },
          ],
        }}
      />
      <Pizarra
        cotizaciones={cotizaciones.ok ? cotizaciones.data : []}
        tasas={mejorDeCadaTipo(opciones).slice(0, 5)}
        liquida={mejoresDelDia(opciones).liquida}
        macro={macro.ok ? macro.data : null}
        merval={merval}
        sp500={mercados.ok ? (mercados.data.indices?.find((i) => i.ticker === "SPY") ?? null) : null}
        abierto={abierto}
      />
      <CintaCotizaciones activos={cinta} />

      <div className="mt-10 flex flex-col gap-14 lg:mt-14 lg:gap-20">
        <Seccion id="donde-rinde" titulo="¿Dónde rinde más tu plata?" bajada="Billeteras, cuentas, fondos, plazos fijos y letras del Tesoro en la misma tasa y en pesos que ganás. Ordena la ganancia: ningún acuerdo comercial lo cambia." href="/pesos/billeteras" verTodo="Ver todas las tasas">
          {opciones.length ? (
            <Suspense>
              <DondeRinde opciones={paraComparador(opciones)} />
            </Suspense>
          ) : (
            <ErrorState titulo="No pudimos traer las tasas." detalle="Mostramos el comparador apenas vuelvan las fuentes." />
          )}
          <SourceNote
            className="mt-4"
            fuentes={[FUENTES.argentinadatos, FUENTES.cnv, FUENTES.data912]}
            actualizado={pesosR.ok ? pesosR.asOf : null}
            estado={pesosR.ok ? pesosR.status : "stale"}
            metodologia="/metodologia#donde-rinde"
          />
        </Seccion>

        {mercados.ok && (accionesMovidas.suben.length > 0 || accionesMovidas.bajan.length > 0) && (
          <LimiteError nombre="Lo que más se movió">
            <Seccion id="movidos" titulo={abierto ? "Lo que más se está moviendo" : "Lo que más se movió en la última rueda"} bajada="Entre lo más operado del día en la Bolsa argentina." href="/mercados" verTodo="Ver todo el mercado">
              <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
                <Movidos titulo="Acciones argentinas" {...accionesMovidas} />
                <Movidos titulo="CEDEARs" {...cedearsMovidos} />
              </div>
              <SourceNote className="mt-4" fuentes={[FUENTES.data912]} actualizado={mercados.asOf} estado={mercados.status} />
            </Seccion>
          </LimiteError>
        )}

        <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          {titulares.length > 0 && (
            <LimiteError nombre="Noticias">
              <Seccion id="noticias" titulo="Noticias" href="/noticias" verTodo="Ver todas">
                <Titulares noticias={titulares} medios={MEDIOS.map((m) => ({ id: m.id, nombre: m.nombre }))} />
              </Seccion>
            </LimiteError>
          )}
          {eventos.length > 0 && (
            <LimiteError nombre="Lo que viene">
              <Seccion id="agenda" titulo="Lo que viene">
                <LoQueViene eventos={eventos} hoy={hoy} />
              </Seccion>
            </LimiteError>
          )}
        </div>

        {historia.cartera && (
          <LimiteError nombre="Tu cartera">
            <ContraQue serie={historia.cartera.serie} vsInflacion={historia.cartera.vsInflacion} vsDolar={historia.cartera.vsDolar} />
          </LimiteError>
        )}
      </div>
    </div>
  );
}
