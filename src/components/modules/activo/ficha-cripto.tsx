import Link from "next/link";
import { Preguntas } from "@/components/modules/preguntas";
import { PageHeader } from "@/components/shell/page-header";
import { SourceNote } from "@/components/ui/frescura";
import { ProviderMark } from "@/components/ui/provider-mark";
import { aPesos, compactar, hoyAR, maximaCaida, primaContraMep, rango, rendimientos, sumarDias, variacionDeVelas, velasEnOtraMoneda, volatilidadAnual, type Vela } from "@/lib/calculos";
import type { FichaCripto } from "@/lib/data/servicios/fichas";
import { FUENTES, type EstadoDato } from "@/lib/data/types";
import { dolares, fechaCorta, numero, pesos, porcentaje } from "@/lib/format";
import { preguntasCripto } from "@/lib/preguntas/cripto";
import { BotonComparar } from "./comparar-boton";
import { AvisoActivo, SeguirActivo } from "./seguir";
import type { SerieGrafico } from "./grafico";
import { GraficoFicha } from "./grafico-ficha";
import { AcercaDe, Aviso, DatosClave, NoticiasActivo, Parecidos, Ruta, TablaRendimiento, type Dato } from "./partes";

const OTRAS: { ticker: string; nombre: string }[] = [
  { ticker: "BTC", nombre: "Bitcoin" },
  { ticker: "ETH", nombre: "Ether" },
  { ticker: "USDT", nombre: "Tether (USDT)" },
  { ticker: "USDC", nombre: "USD Coin (USDC)" },
];

/** Cripto opera todos los días: la volatilidad se anualiza con 365. */
const DIAS_CRIPTO = 365;

/** Ficha de BTC, ETH, USDT o USDC: precio, gráfico, dónde comprar más barato, rendimiento y noticias. */
export function FichaCriptoVista({ f, asOf, estado }: { f: FichaCripto; asOf: string; estado: EstadoDato }) {
  const c = f.cripto;
  const hoy = hoyAR();
  const estable = c.simbolo === "USDT" || c.simbolo === "USDC";
  const unAnioAtras = sumarDias(hoy, -365);

  // BTC y ETH: la serie en dólares (Binance) y en pesos (× dólar cripto de cada día).
  // USDT y USDC: valen un dólar; lo que se mueve es su precio en pesos, el dólar cripto.
  const cierresUsd = f.velasUsd.map((v) => ({ fecha: v.fecha, cierre: v.cierre }));
  const dolarCripto = f.dolarCripto.map((p) => ({ fecha: p.fecha, valor: p.valor }));
  const cierresArs = estable ? dolarCripto.map((p) => ({ fecha: p.fecha, cierre: p.valor })) : aPesos(cierresUsd, dolarCripto);
  const velasBase: Vela[] = estable ? cierresArs.map((p) => ({ ...p, apertura: p.cierre, maximo: p.cierre, minimo: p.cierre, volumen: 0 })) : f.velasUsd;
  const base = estable ? cierresArs : cierresUsd;
  const fmt = (x: number) => (estable ? pesos(x, 2) : dolares(x, 0));
  // BTC y ETH: el precio en dólares de referencia es el de Binance (mercado global). El promedio en dólares de los
  // exchanges locales viene con sobreprecio y no coincide con el gráfico.
  const precioUsd = !estable && cierresUsd.length ? cierresUsd.at(-1)!.cierre : c.precioUsd;

  const rango52 = rango(velasBase, unAnioAtras, estable ? c.precioArs : precioUsd);
  const vol = volatilidadAnual(base, DIAS_CRIPTO, DIAS_CRIPTO);
  const caida = maximaCaida(base, unAnioAtras);
  const brecha = estable && f.mep ? primaContraMep(c.precioArs, f.mep) : null;

  // Últimas 24 h (Binance, velas de 5 min). En pesos: dólares × USDT/ARS del mismo momento.
  const dolarCriptoDia = f.intradiaUsdtArs.map((v) => ({ fecha: v.fecha, valor: v.cierre }));
  const diaUsd = f.intradiaUsd;
  const diaArs = estable ? (c.simbolo === "USDT" ? f.intradiaUsdtArs : f.intradiaUsdcArs) : velasEnOtraMoneda(diaUsd, dolarCriptoDia, "multiplicar");
  const enDia = { etiquetaDia: "en 24 h" };
  const series: SerieGrafico[] = estable
    ? [
        {
          id: "ars",
          etiqueta: "En pesos",
          titulo: `${c.simbolo} en pesos (dólar cripto)`,
          moneda: "$",
          serie: cierresArs.map((p) => [p.fecha, p.cierre]),
          intradia: diaArs.length > 1 ? compactar(diaArs) : undefined,
          variacionDia: variacionDeVelas(diaArs),
          ...enDia,
        },
      ]
    : [
        {
          id: "usd",
          etiqueta: "En dólares",
          titulo: `${c.simbolo} en dólares`,
          moneda: "US$",
          serie: cierresUsd.map((p) => [p.fecha, p.cierre]),
          velas: compactar(f.velasUsd),
          intradia: diaUsd.length > 1 ? compactar(diaUsd) : undefined,
          variacionDia: variacionDeVelas(diaUsd),
          ...enDia,
        },
        {
          id: "ars",
          etiqueta: "En pesos",
          titulo: `${c.simbolo} en pesos`,
          moneda: "$",
          serie: cierresArs.map((p) => [p.fecha, p.cierre]),
          velas: compactar(velasEnOtraMoneda(f.velasUsd, dolarCripto, "multiplicar")),
          intradia: diaArs.length > 1 ? compactar(diaArs) : undefined,
          variacionDia: variacionDeVelas(diaArs),
          ...enDia,
        },
      ];

  const datos: Dato[] = [
    { etiqueta: "Precio en pesos", valor: pesos(c.precioArs, estable ? 2 : 0), ayuda: "Mediana entre exchanges, con comisiones." },
    { etiqueta: "Precio en dólares", valor: precioUsd ? dolares(precioUsd, estable ? 4 : 0) : "—", ayuda: estable ? undefined : "En Binance, el mercado global de referencia." },
    ...(brecha !== null && f.mep
      ? [{ etiqueta: "Contra el dólar MEP", valor: `${brecha >= 0 ? "+" : "−"}${porcentaje(Math.abs(brecha), 1)}`, ayuda: `El MEP está a ${pesos(f.mep, 2)}: comprar ${c.simbolo} sale ${brecha >= 0 ? "más caro" : "más barato"}.` }]
      : []),
    { etiqueta: "Rango de 52 semanas", valor: rango52 ? `${fmt(rango52.minimo)} – ${fmt(rango52.maximo)}` : "—" },
    { etiqueta: "Volatilidad anual", valor: vol !== null ? porcentaje(vol, 1) : "—", ayuda: "Desvío de las variaciones diarias del último año, anualizado (365 días)." },
    { etiqueta: "Máxima caída (1 año)", valor: caida ? <span className="text-loss">{porcentaje(caida.caida, 1)}</span> : "—", ayuda: caida ? `Del ${fechaCorta(caida.pico, true)} al ${fechaCorta(caida.piso, true)}.` : undefined },
  ];
  const baratos = [...c.exchanges].sort((a, b) => a.compras - b.compras).slice(0, 6);

  return (
    <>
      <PageHeader
        eyebrow={<Ruta seccion="Cripto" href="/mercados/cripto" ticker={c.simbolo} />}
        titulo={c.nombre}
        ticker={c.simbolo}
        acciones={
          <div className="flex flex-wrap gap-2">
            <SeguirActivo ticker={c.simbolo} nombre={c.nombre} moneda="ARS" />
            <AvisoActivo ticker={c.simbolo} nombre={c.nombre} precio={c.precioArs} moneda="ARS" />
            {(c.simbolo === "BTC" || c.simbolo === "ETH") && <BotonComparar ticker={c.simbolo} />}
          </div>
        }
        bajada={
          <span className="flex items-center gap-3">
            <ProviderMark activo={c.simbolo} sigla={c.simbolo.slice(0, 2)} tamano={32} />
            <span>{estable ? "Stablecoin: una moneda digital que vale un dólar" : "Criptomoneda"} · se compra en exchanges y billeteras</span>
          </span>
        }
        className="mb-8 lg:mb-12"
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-14">
        <section aria-label="Precio" className="flex min-w-0 flex-col gap-4">
          <GraficoFicha ticker={c.simbolo} series={series} />
          <p className="text-chico text-text-2">
            Hoy: <span className="tabular font-medium text-text">{pesos(c.precioArs, estable ? 2 : 0)}</span>
            {precioUsd && !estable && <> · {dolares(precioUsd, 0)} en Binance</>}
          </p>
        </section>
        <DatosClave datos={datos} />
      </div>

      {baratos.length > 0 && (
        <section aria-labelledby="donde-comprar" className="mt-12 lg:mt-16">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="donde-comprar" className="text-h3">
              Dónde comprar más barato
            </h2>
            <Link href={estable ? `/dolar/comprar?activo=${c.simbolo}` : "/mercados/cripto"} className="text-chico text-text-2 underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-text">
              {estable ? "Ver dónde conviene comprar dólares hoy" : "Ver el precio en todos los exchanges"}
            </Link>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full text-[15px] md:min-w-[480px]">
              <thead>
                <tr className="text-left text-micro text-text-3">
                  <th className="pb-2 font-normal">Exchange</th>
                  <th className="pb-2 text-right font-normal">Comprás a</th>
                  <th className="hidden pb-2 text-right font-normal md:table-cell">Vendés a</th>
                  <th className="hidden pb-2 text-right font-normal md:table-cell">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {baratos.map((e, i) => (
                  <tr key={e.id} className={i === 0 ? "border-t border-border bg-accent-soft" : "border-t border-border"}>
                    <td className="py-3 pr-3">
                      <span className="flex items-center gap-2.5">
                        <ProviderMark proveedorId={e.id} sigla={e.nombre.slice(0, 2)} tamano={24} />
                        <span className="min-w-0">
                          <span className="block font-medium">{e.nombre}</span>
                          {/* En el celular, la venta va debajo del nombre (y la diferencia, solo en la compu): la tabla entra sin deslizar (DISENO.md §12). */}
                          <span className="tabular block text-micro text-text-3 md:hidden">Vendés a {pesos(e.vendes, estable ? 2 : 0)}</span>
                        </span>
                      </span>
                    </td>
                    <td className="tabular py-3 text-right font-medium">{pesos(e.compras, estable ? 2 : 0)}</td>
                    <td className="tabular hidden py-3 text-right text-text-2 md:table-cell">{pesos(e.vendes, estable ? 2 : 0)}</td>
                    <td className="tabular hidden py-3 text-right text-text-2 md:table-cell">{porcentaje(e.spread, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-micro text-text-3">Precios finales con comisiones, según CriptoYa. Ordenado solo por precio de compra.</p>
        </section>
      )}

      <Preguntas
        id="preguntas-cripto"
        titulo={c.simbolo === "USDT" ? "El dólar cripto, en pocas palabras" : `Comprar ${c.simbolo === "USDC" ? "USDC" : c.nombre} desde Argentina`}
        preguntas={preguntasCripto({ cripto: c, precioUsd, mep: f.mep })}
      />

      <TablaRendimiento
        anio={hoy.slice(0, 4)}
        filas={
          estable
            ? [["En pesos", rendimientos(cierresArs, hoy)]]
            : [
                ["En dólares", rendimientos(cierresUsd, hoy)],
                ["En pesos", rendimientos(cierresArs, hoy)],
              ]
        }
        nota={
          estable
            ? "Variación de su precio en pesos (el dólar cripto). En dólares, una stablecoin no sube ni baja."
            : "En pesos, cada precio en dólares se multiplica por el dólar cripto de ese día. La historia en dólares arranca en agosto de 2017 (Binance); en pesos, en febrero de 2023, cuando empieza el dólar cripto diario: por eso no hay 5 años en pesos."
        }
      />

      <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-14">
        <NoticiasActivo titulo={`Noticias de ${estable ? "cripto y stablecoins" : c.nombre}`} noticias={f.noticias} vacio="No encontramos noticias de cripto en los últimos días." />
        <AcercaDe
          titulo="Qué es"
          texto={f.acerca ? <p>{f.acerca.texto}</p> : null}
          datos={[
            ["Tipo", estable ? "Stablecoin" : "Criptomoneda"],
            ["Símbolo", <span key="s" className="font-mono">{c.simbolo}</span>],
            ["Exchanges con precio", numero(c.exchanges.length, 0)],
          ]}
        />
      </div>

      <Parecidos titulo="Otras cripto" items={OTRAS.filter((o) => o.ticker !== c.simbolo).map((o) => ({ ticker: o.ticker, nombre: o.nombre, valor: "Ver ficha" }))} />

      <SourceNote
        conFuente
        className="mt-12"
        fuentes={[FUENTES.criptoya, ...(estable ? [] : [FUENTES.binance]), FUENTES.argentinadatos, ...(f.acerca ? [FUENTES.wikipedia] : [])]}
        actualizado={asOf}
        estado={estado}
        metodologia="/metodologia#activo"
      >
        <span aria-hidden>·</span>
        <span>{estable ? "Historia: dólar cripto (ArgentinaDatos)" : "Historia en dólares: Binance; en pesos, × dólar cripto"}</span>
      </SourceNote>
      <Aviso />
    </>
  );
}
