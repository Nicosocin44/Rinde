import type { FechaISO } from "@/lib/calculos";
import { numero, pesos } from "@/lib/format";
import { puntoEn } from "./calculos";
import type { Grafico } from "./tipos";

/**
 * Gráficos de línea del informe en SVG (para el PDF): eje de valores con tres marcas, fechas abajo y la semana del
 * informe sombreada. Puro, sin dependencias: el PDF no corre JavaScript para dibujarlos.
 */

const FORMATOS: Record<Grafico["formato"], (v: number) => string> = {
  pesos: (v) => pesos(v, 0),
  entero: (v) => numero(v, 0),
  porcentaje: (v) => `${v > 0.05 ? "+" : ""}${numero(v, 0)} %`,
};

const diaMes = (f: FechaISO) => `${Number(f.slice(8, 10))}/${Number(f.slice(5, 7))}`;

export function graficoSvg(g: Grafico, { ancho = 520, alto = 170, semanaDesde }: { ancho?: number; alto?: number; semanaDesde: FechaISO }): string {
  const [principal] = g.series;
  const fechas = principal?.puntos.map((p) => p.fecha) ?? [];
  if (fechas.length < 2) return `<svg viewBox="0 0 ${ancho} ${alto}" width="100%" role="img"><text x="${ancho / 2}" y="${alto / 2}" text-anchor="middle" class="eje">Sin datos suficientes</text></svg>`;

  // Todas las series sobre las fechas de la primera (si a otra le falta un día, repite su último valor).
  const series = g.series.map((s) => ({ ...s, valores: fechas.map((f) => puntoEn(s.puntos, f)?.valor ?? null) }));
  const todos = series.flatMap((s) => s.valores.filter((v): v is number => v !== null));
  let lo = Math.min(...todos);
  let hi = Math.max(...todos);
  const margen = (hi - lo) * 0.12 || Math.abs(hi) * 0.01 || 1;
  lo -= margen;
  hi += margen;

  const [izq, der, arr, aba] = [56, 14, 12, 26];
  const n = fechas.length;
  const x = (i: number) => izq + (i * (ancho - izq - der)) / (n - 1);
  const y = (v: number) => arr + ((hi - v) * (alto - arr - aba)) / (hi - lo);
  const f1 = (v: number) => v.toFixed(1);
  const formato = FORMATOS[g.formato];

  const partes = [`<svg viewBox="0 0 ${ancho} ${alto}" width="100%" role="img">`];
  const desde = fechas.findIndex((f) => f >= semanaDesde);
  if (desde >= 0) {
    const xa = Math.max(izq, x(desde) - (x(1) - x(0)) / 2);
    partes.push(`<rect x="${f1(xa)}" y="${arr}" width="${f1(ancho - der - xa)}" height="${alto - arr - aba}" fill="#fff4cf" />`);
  }
  for (let k = 0; k < 3; k++) {
    const v = lo + margen + (k * (hi - lo - 2 * margen)) / 2;
    partes.push(`<line x1="${izq}" x2="${ancho - der}" y1="${f1(y(v))}" y2="${f1(y(v))}" stroke="#e6e5df" stroke-width="1" />`);
    partes.push(`<text x="${izq - 8}" y="${f1(y(v) + 4)}" text-anchor="end" class="eje">${formato(v)}</text>`);
  }
  // Fechas: no más de 8 etiquetas, siempre la última.
  const paso = Math.ceil(n / 8);
  fechas.forEach((f, i) => {
    if ((n - 1 - i) % paso === 0) partes.push(`<text x="${f1(x(i))}" y="${alto - 6}" text-anchor="middle" class="eje">${diaMes(f)}</text>`);
  });
  for (const s of series) {
    const pts = s.valores.flatMap((v, i) => (v === null ? [] : [`${f1(x(i))},${f1(y(v))}`])).join(" ");
    partes.push(`<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />`);
    const ult = s.valores.length - 1;
    const v = s.valores[ult];
    if (v !== null && v !== undefined) partes.push(`<circle cx="${f1(x(ult))}" cy="${f1(y(v))}" r="4" fill="${s.color}" />`);
  }
  partes.push("</svg>");
  return partes.join("");
}
