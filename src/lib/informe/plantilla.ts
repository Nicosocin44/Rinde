import { delta, pesos } from "@/lib/format";
import { diaCorto, diaLargo, diaMes, fechaNumerica, finDeSemana, hora, rangoSemana } from "./fechas";
import { graficoSvg } from "./graficos";
import type { CarteraInforme, CategoriaNoticia, ContenidoInforme, FilaAgenda } from "./tipos";

/**
 * El HTML del PDF del informe semanal Pro (A4, cuatro páginas). Es el diseño que aprobaron los fundadores el 15/12/2026,
 * con los datos de la semana. Puro: recibe el contenido, la cartera del usuario y las fuentes (en base64).
 */

export type Fuentes = { display: string; cuerpo: string; mono: string };

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CHIP: Record<CategoriaNoticia, string> = {
  Gobierno: "coral",
  Economía: "coral",
  Dólar: "verde",
  Tasas: "celeste",
  Bonos: "lila",
  Acciones: "sol",
  Cripto: "gris",
  Mundo: "celeste",
};

const tono = (x: number | null) => (x === null ? "" : x > 0.00005 ? "gana" : x < -0.00005 ? "pierde" : "");

function css(f: Fuentes): string {
  return `
@font-face { font-family: "Bricolage"; src: url(data:font/woff2;base64,${f.display}) format("woff2"); font-weight: 200 800; }
@font-face { font-family: "Instrument"; src: url(data:font/woff2;base64,${f.cuerpo}) format("woff2"); font-weight: 400 700; }
@font-face { font-family: "GeistMono"; src: url(data:font/woff2;base64,${f.mono}) format("woff2"); font-weight: 100 900; }
:root {
  --tinta: #111110; --papel: #f4f3ef; --papel-2: #eae9e3; --blanco: #fff;
  --texto-2: #4d4c48; --texto-3: #6d6c66; --borde: rgba(17, 17, 15, 0.12);
  --sol: #ffc93c; --sol-suave: #fff1c7; --gana: #0b7a48; --pierde: #c2353a; --azul: #2f6fd6;
  --verde-suave: #d9f7e5; --celeste-suave: #dcefff; --coral-suave: #ffe2d8; --lila-suave: #ece6ff;
  --display: "Bricolage", "Segoe UI", sans-serif; --cuerpo: "Instrument", "Segoe UI", sans-serif; --mono: "GeistMono", Consolas, monospace;
}
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font: 10pt/1.5 var(--cuerpo); color: var(--tinta); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
a { color: inherit; text-decoration: none; }
.pagina { width: 210mm; height: 297mm; padding: 15mm 16mm 13mm; position: relative; overflow: hidden; page-break-after: always; background: var(--blanco); display: flex; flex-direction: column; gap: 5mm; }
.pagina:last-child { page-break-after: auto; }
.cabecera { display: flex; justify-content: space-between; align-items: center; }
.marca { display: inline-flex; align-items: baseline; font: 800 17pt/1 var(--display); letter-spacing: -0.06em; }
.marca i { display: inline-block; width: 0.26em; height: 0.26em; border-radius: 50%; background: var(--sol); margin-left: 0.06em; }
.chip { white-space: nowrap; display: inline-block; padding: 1.5mm 3.2mm; border-radius: 999px; font: 600 7.4pt/1 var(--cuerpo); letter-spacing: 0.06em; text-transform: uppercase; }
.chip.gris { background: var(--papel-2); color: var(--texto-2); }
.chip.negro { background: var(--tinta); color: var(--papel); }
.chip.verde { background: var(--verde-suave); color: #0a6b3c; }
.chip.celeste { background: var(--celeste-suave); color: #11558f; }
.chip.coral { background: var(--coral-suave); color: #9c3414; }
.chip.lila { background: var(--lila-suave); color: #4d3699; }
.chip.sol { background: var(--sol-suave); color: #7a5600; }
h1, h2, h3 { font-family: var(--display); margin: 0; letter-spacing: -0.03em; }
h1 { font-size: 30pt; line-height: 0.98; font-weight: 800; }
h2 { font-size: 17pt; line-height: 1.05; font-weight: 800; }
h3 { font-size: 11.5pt; line-height: 1.2; font-weight: 700; letter-spacing: -0.015em; }
p { margin: 0; }
.bajada { font-size: 11.5pt; line-height: 1.45; color: var(--texto-2); max-width: 165mm; }
.etiqueta { font: 600 7.4pt/1 var(--cuerpo); letter-spacing: 0.08em; text-transform: uppercase; color: var(--texto-3); }
.pie { position: absolute; left: 16mm; right: 16mm; bottom: 8mm; display: flex; justify-content: space-between; font: 7.4pt/1 var(--mono); color: var(--texto-3); }
.gana { color: var(--gana); } .pierde { color: var(--pierde); }
.datos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; }
.dato { background: var(--papel); border-radius: 3.5mm; padding: 4mm; display: flex; flex-direction: column; gap: 1.2mm; }
.dato span { font-size: 8.4pt; color: var(--texto-2); }
.dato b { font: 800 16pt/1.05 var(--display); letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.dato em { font-style: normal; font-size: 8.6pt; font-weight: 600; }
.dato em.neutro { color: var(--texto-3); font-weight: 500; }
.dato.destacado { background: var(--tinta); color: var(--papel); }
.dato.destacado span { color: #c9c8c1; }
.dato.destacado em, .dato.destacado em.gana { color: #7fe0a8; }
.dato.destacado em.pierde { color: #ff9a9e; }
.graficos { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; }
.grafico { border: 1px solid var(--borde); border-radius: 3.5mm; padding: 4mm 4mm 2mm; display: flex; flex-direction: column; gap: 1.5mm; }
.grafico .eje { font: 7pt var(--mono); fill: #6d6c66; }
.leyenda { display: flex; gap: 4mm; font-size: 8pt; color: var(--texto-2); }
.leyenda i { display: inline-block; width: 3mm; height: 1mm; border-radius: 1mm; margin-right: 1.4mm; vertical-align: middle; }
.nota { font-size: 7.8pt; color: var(--texto-3); line-height: 1.4; }
.negra { background: var(--tinta); color: var(--papel); border-radius: 3.5mm; padding: 4.5mm 5mm; display: flex; gap: 4mm; align-items: flex-start; }
.negra .punto { width: 3.4mm; height: 3.4mm; border-radius: 50%; background: var(--sol); flex-shrink: 0; margin-top: 1.4mm; }
.negra p { font: 600 11pt/1.4 var(--display); letter-spacing: -0.01em; }
.noticias { display: flex; flex-direction: column; border-top: 1.5px solid var(--tinta); }
.noticia { display: grid; grid-template-columns: 30mm 1fr; gap: 5mm; padding: 4.2mm 0; border-bottom: 1px solid var(--borde); }
.noticia .izq { display: flex; flex-direction: column; gap: 2mm; align-items: flex-start; }
.noticia .fecha { font: 7.6pt var(--mono); color: var(--texto-3); }
.noticia h3 { margin-bottom: 1.2mm; }
.noticia p { font-size: 9.4pt; color: var(--texto-2); line-height: 1.45; }
.noticia .fuente { font-size: 8pt; color: var(--azul); margin-top: 1.4mm; }
.cartera { display: grid; grid-template-columns: 1fr 1.6fr; gap: 5mm; }
.resumen-cartera { background: var(--papel); border-radius: 3.5mm; padding: 5mm; display: flex; flex-direction: column; gap: 3mm; }
.resumen-cartera .total { font: 800 21pt/1 var(--display); letter-spacing: -0.03em; }
.contra { display: flex; flex-direction: column; gap: 1.6mm; font-size: 9pt; }
.contra div { display: flex; justify-content: space-between; gap: 3mm; border-top: 1px solid var(--borde); padding-top: 1.6mm; }
.contra b { white-space: nowrap; }
.sin-cartera { background: var(--papel); border-radius: 3.5mm; padding: 5mm 6mm; display: flex; flex-direction: column; gap: 2mm; }
.sin-cartera p { font-size: 10.5pt; line-height: 1.5; color: var(--texto-2); }
.sin-cartera b { color: var(--tinta); }
.ideas { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 4mm; }
.ideas div { border: 1px solid var(--borde); border-radius: 3.5mm; padding: 3.8mm 4.2mm; }
.ideas b { display: block; font: 700 10.5pt/1.25 var(--display); letter-spacing: -0.01em; margin-bottom: 1.2mm; }
.ideas p { font-size: 8.8pt; line-height: 1.42; color: var(--texto-2); }
table { width: 100%; border-collapse: collapse; font-size: 9pt; }
th { text-align: left; font: 600 7pt/1.2 var(--cuerpo); letter-spacing: 0.06em; text-transform: uppercase; color: var(--texto-3); padding: 0 2mm 1.6mm; border-bottom: 1.5px solid var(--tinta); }
td { padding: 2.2mm 2mm; border-bottom: 1px solid var(--borde); font-variant-numeric: tabular-nums; }
td.der, th.der { text-align: right; }
.agenda { display: grid; grid-template-columns: 31mm 1fr; border-top: 1.5px solid var(--tinta); font-size: 9.2pt; }
.agenda .h { font: 500 8.4pt/1.3 var(--mono); padding: 2.4mm 0; border-bottom: 1px solid var(--borde); white-space: nowrap; }
.agenda .q { padding: 2.2mm 0; border-bottom: 1px solid var(--borde); color: var(--texto-2); display: grid; grid-template-columns: 19mm 1fr; gap: 2.5mm; align-items: baseline; }
.agenda .q .chip { justify-self: start; }
.agenda .q b { color: var(--tinta); font-weight: 600; }
.ranking { display: flex; flex-direction: column; border-top: 1.5px solid var(--tinta); }
.ranking .fila { display: grid; grid-template-columns: 58mm 1fr 17mm; gap: 4mm; align-items: center; padding: 2.1mm 0; border-bottom: 1px solid var(--borde); }
.ranking .fila.ref { background: #fffaeb; }
.ranking .nombre { display: flex; flex-direction: column; line-height: 1.25; }
.ranking .nombre b { font-weight: 600; font-size: 9.6pt; }
.ranking .nombre span { font-size: 7.8pt; color: var(--texto-3); }
.ranking .pista { position: relative; height: 4.6mm; }
.ranking .eje { position: absolute; top: -1.5mm; bottom: -1.5mm; width: 1px; background: var(--tinta); opacity: 0.35; }
.ranking .barra { position: absolute; top: 0; bottom: 0; border-radius: 1mm; }
.ranking .valor { text-align: right; font: 700 10.5pt/1 var(--display); font-variant-numeric: tabular-nums; }
.tasas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; }
.tasa { border: 1px solid var(--borde); border-radius: 3.5mm; padding: 3.6mm; display: flex; flex-direction: column; gap: 1.2mm; }
.tasa .tipo { font: 600 7.2pt/1 var(--cuerpo); letter-spacing: 0.06em; text-transform: uppercase; color: var(--texto-3); }
.tasa .quien { font-weight: 600; font-size: 9.6pt; line-height: 1.25; }
.tasa .det { font-size: 7.8pt; color: var(--texto-3); line-height: 1.3; }
.tasa .gan { margin-top: auto; padding-top: 2mm; border-top: 1px solid var(--borde); display: flex; flex-direction: column; gap: 0.4mm; }
.tasa .gan b { font: 800 14pt/1 var(--display); letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.tasa .gan span { font-size: 7.8pt; color: var(--texto-2); }
`;
}

const cabecera = (chip: string, color: string) => `<div class="cabecera"><span class="marca">rinde<i></i></span><span class="chip ${color}">${esc(chip)}</span></div>`;
const pie = (c: ContenidoInforme, n: number) => `<div class="pie"><span>Rinde · Informe semanal Pro · ${fechaNumerica(c.semana)}</span><span>${n}</span></div>`;

function paginaNumeros(c: ContenidoInforme): string {
  const fin = finDeSemana(c.lunes, c.ultimo);
  const datos = c.cifras
    .map((x) => {
      const valorTono = x.id === "merval" ? ` class="${x.tono === "neutro" ? "" : x.tono}"` : "";
      const em = x.detalle ? `<em class="${x.id === "merval" || x.tono === "neutro" ? "neutro" : x.tono}">${esc(x.detalle)}</em>` : "";
      return `<div class="dato${x.destacada ? " destacado" : ""}"><span>${esc(x.nombre)}</span><b${valorTono}>${esc(x.valor)}</b>${em}</div>`;
    })
    .join("");
  const { dolar, riesgo, merval } = c.graficos;
  const leyenda = dolar.series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.nombre)}</span>`).join("");
  return `<section class="pagina">
  ${cabecera("Informe semanal · Pro", "negro")}
  <div style="display:flex;flex-direction:column;gap:3mm">
    <span class="etiqueta">Semana ${esc(rangoSemana(c.lunes, fin))}</span>
    <h1>${esc(c.redaccion.titulo)}</h1>
    <p class="bajada">${esc(c.redaccion.bajada)}</p>
  </div>
  <div class="datos">${datos}</div>
  <p class="nota">${esc(c.notaCifras)}</p>
  <div class="grafico">
    <div style="display:flex;justify-content:space-between;align-items:baseline"><h3>${esc(dolar.titulo)}</h3><div class="leyenda">${leyenda}<span><i style="background:#fff4cf;height:3mm;width:4mm"></i>Esta semana</span></div></div>
    ${graficoSvg(dolar, { ancho: 700, alto: 170, semanaDesde: c.lunes })}
  </div>
  <div class="graficos">
    <div class="grafico"><h3>${esc(riesgo.titulo)}</h3>${graficoSvg(riesgo, { ancho: 340, alto: 150, semanaDesde: c.lunes })}</div>
    <div class="grafico"><h3>${esc(merval.titulo)}</h3>${graficoSvg(merval, { ancho: 340, alto: 150, semanaDesde: c.lunes })}</div>
  </div>
  <div class="negra"><span class="punto"></span><p>${esc(c.redaccion.destacado)}</p></div>
  ${pie(c, 1)}
</section>`;
}

function paginaNoticias(c: ContenidoInforme): string {
  const filas = c.redaccion.noticias
    .map((n) => {
      const dias = [...new Set(n.fuentes.map((f) => f.fecha.slice(0, 10)))].sort().slice(-2).map(diaCorto).join(" · ");
      const links = n.fuentes.map((f) => `<a href="${esc(f.url)}">${esc(f.medio)}</a>`).join(" · ");
      return `<div class="noticia"><div class="izq"><span class="chip ${CHIP[n.categoria]}">${esc(n.categoria)}</span><span class="fecha">${esc(dias)}</span></div><div><h3>${esc(n.titulo)}</h3><p>${esc(n.resumen)}</p><div class="fuente">Leer en ${links} →</div></div></div>`;
    })
    .join("");
  return `<section class="pagina">
  ${cabecera("Lo que pasó", "gris")}
  <h2>Las noticias de la semana</h2>
  <p class="bajada" style="font-size:10.5pt">Resumidas con nuestras palabras. Cada una con el link al medio que la publicó.</p>
  <div class="noticias">${filas}</div>
  ${pie(c, 2)}
</section>`;
}

function paginaRendimiento(c: ContenidoInforme): string {
  const filas = c.ranking
    .map((f) => {
      const color = f.referencia ? "var(--sol)" : f.variacion >= 0 ? "var(--gana)" : "var(--pierde)";
      const detalle = f.detalle ? `<span>${esc(f.detalle)}</span>` : "";
      const pct = (x: number) => `${x.toFixed(2)}%`;
      return `<div class="fila${f.referencia ? " ref" : ""}"><div class="nombre"><b>${esc(f.nombre)}</b>${detalle}</div><div class="pista"><span class="eje" style="left:${pct(f.eje)}"></span><span class="barra" style="left:${pct(f.desde)};width:${pct(f.ancho)};background:${color}"></span></div><div class="valor ${f.referencia ? "" : tono(f.variacion)}">${delta(f.variacion, 1)}</div></div>`;
    })
    .join("");
  const tasas = c.tasas
    .map((t) => `<div class="tasa"><span class="tipo">${esc(t.tipo)}</span><span class="quien">${esc(t.quien)}</span><span class="det">${esc(t.detalle)}</span><div class="gan"><b>${pesos(t.ganancia, 0)}</b><span>ganás en 30 días</span></div></div>`)
    .join("");
  const desde = c.base ? diaLargo(c.base) : "el cierre anterior";
  const hasta = c.ultimo ? diaLargo(c.ultimo) : "el último cierre";
  return `<section class="pagina">
  ${cabecera("Dónde rindió más", "verde")}
  <h2>¿Dónde rindió más la plata?</h2>
  <p class="bajada" style="font-size:10.5pt">Cuánto ganó o perdió cada opción del ${esc(desde)} al ${esc(hasta)}. La barra amarilla es la inflación: lo que quedó debajo perdió contra los precios.</p>
  <div class="ranking">${filas}</div>
  <p class="nota">${esc(c.notaRanking)}</p>
  ${
    tasas
      ? `<h2 style="margin-top:2mm">Con $ 1.000.000, a 30 días</h2>
  <p class="bajada" style="font-size:10.5pt;margin-top:-2mm">Las mejores tasas de hoy, sin condiciones especiales, para lo que necesita la mayoría: no tocarla un mes o tenerla siempre a mano.</p>
  <div class="tasas">${tasas}</div>`
      : ""
  }
  ${pie(c, 3)}
</section>`;
}

function filaAgenda(a: FilaAgenda): string {
  const h = hora(a.hora);
  const chip = a.pais === "feriado" ? `<span class="chip gris">Feriado</span>` : a.pais === "US" ? `<span class="chip celeste">EE.UU.</span>` : `<span class="chip coral">AR</span>`;
  return `<span class="h">${esc(diaCorto(a.fecha))}${h ? ` · ${esc(h)}` : ""}</span><div class="q">${chip}<span><b>${esc(a.titulo)}</b>${a.detalle ? ` ${esc(a.detalle)}` : ""}</span></div>`;
}

function paginaCartera(c: ContenidoInforme, cartera: CarteraInforme): string {
  const fin = c.ultimo ?? c.hasta;
  let bloque: string;
  if (cartera) {
    const contra = [
      ["Contra el dólar MEP", cartera.contraMep],
      ["Contra el plazo fijo a 30 días", cartera.contraPlazoFijo],
      ["Contra la inflación de la semana (estimada)", cartera.contraInflacion],
    ]
      .filter((x): x is [string, number] => x[1] !== null)
      .map(([t, v]) => `<div><span>${t}</span><b class="${tono(v)}">${delta(v, 1)}</b></div>`)
      .join("");
    const filas = cartera.filas
      .map((f) => `<tr><td>${esc(f.nombre)}</td><td class="der">${pesos(f.valor, 0)}</td><td class="der ${tono(f.variacion)}">${f.variacion === null ? "—" : delta(f.variacion, 1)}</td></tr>`)
      .join("");
    bloque = `<h2>Tu cartera esta semana</h2>
  <div class="cartera">
    <div class="resumen-cartera">
      <span class="etiqueta">Total al ${diaMes(fin)}</span>
      <span class="total">${pesos(cartera.total, 0)}</span>
      <span class="${tono(cartera.variacion)}" style="font-weight:600">${delta(cartera.variacion, 1)} en la semana</span>
      <div class="contra">${contra}</div>
    </div>
    <div>
      <table><thead><tr><th>Activo</th><th class="der">Valor</th><th class="der">Semana</th></tr></thead><tbody>${filas}</tbody></table>
      ${cartera.proximos ? `<p class="nota" style="margin-top:2mm">${esc(cartera.proximos)}</p>` : ""}
    </div>
  </div>
  ${cartera.ideas.length ? `<div class="ideas">${cartera.ideas.map((i) => `<div><b>${esc(i.titulo)}</b><p>${esc(i.cuenta)}</p></div>`).join("")}</div>` : ""}`;
  } else {
    bloque = `<h2>Tu cartera, desde el próximo informe</h2>
  <div class="sin-cartera">
    <p>Cargá tu cartera en <b>donderinde.com.ar/cartera</b> con tu cuenta de Rinde. El domingo que viene vas a ver acá cuánto ganó o perdió en la semana, activo por activo, y cómo le fue contra el dólar MEP, el plazo fijo y la inflación.</p>
  </div>`;
  }
  // Con ideas hay menos lugar: la página es de alto fijo.
  const maximo = !cartera ? 11 : cartera.ideas.length ? 4 : 7;
  const agenda = c.agenda.slice(0, maximo).map(filaAgenda).join("");
  return `<section class="pagina">
  ${cabecera("Tu cartera", "sol")}
  ${bloque}
  ${agenda ? `<h2 style="margin-top:2mm">Lo que viene</h2><div class="agenda">${agenda}</div>` : ""}
  ${pie(c, 4)}
</section>`;
}

export function htmlInforme(c: ContenidoInforme, cartera: CarteraInforme, fuentes: Fuentes): string {
  return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Rinde · Informe semanal Pro · ${fechaNumerica(c.semana)}</title><style>${css(fuentes)}</style></head>
<body>
${paginaNumeros(c)}
${paginaNoticias(c)}
${paginaRendimiento(c)}
${paginaCartera(c, cartera)}
</body>
</html>`;
}

