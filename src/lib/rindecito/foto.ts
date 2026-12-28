import { textoEstado, textoUltimoDato } from "@/components/ui/estado-dato";
import type { DatosPesos } from "@/lib/data/servicios/pesos";
import type { Merval } from "@/lib/data/servicios/mercados";
import type { Accion, BonoUsd, Cargado, Cedear, Cripto, CotizacionDolar, Macro, OpcionPesos } from "@/lib/data/types";
import { delta, fechaCorta, fechaLarga, hora, numero, pesos, porcentaje } from "@/lib/format";

/**
 * La "foto del día" que lee Rindecito: lo que muestra el sitio en este momento, en texto corto, con la hora y el estado
 * de cada bloque. Puro (se testea aparte). No incluye nada de `partners.ts`: Rindecito no sabe quién es afiliado.
 */

export type EntradaFoto = {
  ahora: Date;
  dolar: Cargado<CotizacionDolar[]> | null;
  pesos: Cargado<DatosPesos> | null;
  macro: Cargado<Macro> | null;
  bonos: Cargado<{ bonos: BonoUsd[] }> | null;
  mercados: Cargado<{ cedears: Cedear[]; acciones: Accion[] }> | null;
  cripto: Cargado<Cripto[]> | null;
  merval: Merval | null;
};

const SIN = "Sin datos en este momento.";
const estado = (r: { status: Parameters<typeof textoEstado>[0]; asOf: string }) => textoEstado(r.status, r.asOf);
const enElDia = (v: number | null) => (v === null ? "" : ` · ${delta(v)} en el día`);

const TIPO: Record<OpcionPesos["tipo"], string> = { billetera: "billetera", cuenta: "cuenta remunerada", fci: "fondo money market", plazo_fijo: "plazo fijo", caucion: "caución", lecap: "LECAP" };
const POR_TIPO: Record<OpcionPesos["tipo"], number> = { billetera: 6, cuenta: 5, fci: 5, plazo_fijo: 6, caucion: 3, lecap: 0 };
const LIQUIDEZ: Record<OpcionPesos["liquidez"], string> = { inmediata: "disponible al instante", "24hs": "disponible en 24 h", al_vencimiento: "al vencimiento", mercado: "se vende en el mercado" };

function bloqueDolar(r: EntradaFoto["dolar"]): string {
  if (!r?.ok || r.data.length === 0) return `## Dólar\n${SIN}`;
  const filas = r.data.map((c) => {
    const compra = c.compra !== null ? `compra ${pesos(c.compra)} · ` : "";
    const brecha = c.brecha !== null && c.id !== "oficial" ? ` · brecha ${porcentaje(c.brecha, 1)}` : "";
    const deCuando = c.respaldo === "ultimo_valido" ? ` · ${textoUltimoDato(c.asOf)}` : "";
    return `- ${c.nombre}: ${compra}venta ${pesos(c.venta)}${enElDia(c.variacion)}${brecha}${deCuando}`;
  });
  return `## Dólar [${estado(r)}]\n${filas.join("\n")}`;
}

function bloquePesos(r: EntradaFoto["pesos"]): string {
  if (!r?.ok) return `## Tasas en pesos\n${SIN}`;
  const d = r.data;
  const partes: string[] = [];

  // Las mejores de cada tipo (si no, los plazos fijos tapan a billeteras y fondos), juntas y de mayor a menor TEA.
  const comparables = d.opciones.filter((o) => !o.condicionEspecial && o.tipo !== "lecap").sort((a, b) => b.tea - a.tea);
  const porTipo = new Map<OpcionPesos["tipo"], number>();
  const elegidas = comparables.filter((o) => {
    const n = porTipo.get(o.tipo) ?? 0;
    porTipo.set(o.tipo, n + 1);
    return n < POR_TIPO[o.tipo];
  });
  if (elegidas.length > 0) {
    const filas = elegidas.map((o) => {
      const plazo = o.plazoDias ? ` · plazo ${o.plazoDias} días` : "";
      const tope = o.tope ? ` · rinde hasta ${pesos(o.tope, 0)}` : "";
      return `- ${o.nombre}${o.detalle ? ` (${o.detalle})` : ""}: TNA ${porcentaje(o.tna)} · TEA ${porcentaje(o.tea)} · ${TIPO[o.tipo]}${plazo} · ${LIQUIDEZ[o.liquidez]}${tope} · garantía: ${o.garantia}`;
    });
    partes.push(`## Dónde rinden más los pesos: las mejores de cada tipo, de mayor a menor TEA (sin condiciones especiales) [${estado(r)}]\n${filas.join("\n")}`);
  }

  const especiales = d.opciones.filter((o) => o.condicionEspecial).sort((a, b) => b.tea - a.tea);
  if (especiales.length > 0) {
    const filas = especiales.slice(0, 5).map((o) => `- ${o.nombre}: TNA ${porcentaje(o.tna)} · condición: ${o.condicion ?? "con requisitos"}`);
    partes.push(`## Tasas con condiciones especiales (no comparables con las de arriba)\n${filas.join("\n")}`);
  }

  const bancos = d.plazosFijos.filter((b) => b.tnaClientes !== null || b.tnaNoClientes !== null).sort((a, b) => (b.tnaClientes ?? b.tnaNoClientes ?? 0) - (a.tnaClientes ?? a.tnaNoClientes ?? 0));
  if (bancos.length > 0) {
    const est = d.estados.plazosFijos.asOf ? ` [${fechaCorta(d.estados.plazosFijos.asOf)}]` : "";
    const filas = bancos.slice(0, 12).map((b) => {
      const clientes = b.tnaClientes !== null ? `TNA ${porcentaje(b.tnaClientes)} para clientes` : "";
      const otros = b.tnaNoClientes !== null ? `${clientes ? " · " : "TNA "}${porcentaje(b.tnaNoClientes)} para no clientes` : "";
      return `- ${b.banco}: ${clientes}${otros}`;
    });
    partes.push(`## Plazo fijo a 30 días por banco${est}\n${filas.join("\n")}`);
  }

  if (d.cauciones.lista.length > 0) {
    const filas = d.cauciones.lista.slice(0, 5).map((c) => `- ${c.plazoDias} ${c.plazoDias === 1 ? "día" : "días"}: TNA ${porcentaje(c.tna)} · TEA ${porcentaje(c.tea)}`);
    // Con el mismo estado que muestra /pesos/caucion.
    const cuando = d.cauciones.ultimaRueda ? ` [${textoEstado(d.cauciones.vigente ? "close" : "stale", d.cauciones.ultimaRueda)}]` : "";
    partes.push(`## Caución colocadora en pesos${cuando}\n${filas.join("\n")}`);
  }

  const letras = d.curva.letras.filter((l) => l.enCurva).sort((a, b) => a.dias - b.dias);
  if (letras.length > 0) {
    const filas = letras.map((l) => `- ${l.ticker} (${l.tipo}, vence el ${fechaCorta(l.vencimiento)}, ${l.dias} días): precio ${numero(l.precio)} por 100 · TNA ${porcentaje(l.tna)} · TEA ${porcentaje(l.tea)} · TEM ${porcentaje(l.tem)}`);
    const est = d.estados.lecaps.asOf ? ` [${estado({ status: r.status, asOf: d.estados.lecaps.asOf })}]` : "";
    partes.push(`## LECAPs y BONCAPs (tasa fija en pesos, del Tesoro), de la más corta a la más larga${est}\n${filas.join("\n")}`);
  }

  return partes.length > 0 ? partes.join("\n\n") : `## Tasas en pesos\n${SIN}`;
}

const mesYAnio = (fecha: string) => new Date(`${fecha.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });

function bloqueMacro(r: EntradaFoto["macro"]): string {
  if (!r?.ok) return `## Inflación y riesgo país\n${SIN}`;
  const m = r.data;
  const filas: string[] = [];
  const ultima = m.inflacionMensual.at(-1);
  if (ultima) filas.push(`- Inflación de ${mesYAnio(ultima.fecha)} (INDEC): ${porcentaje(ultima.valor, 1)} mensual`);
  if (m.inflacionInteranual !== null) filas.push(`- Inflación de los últimos 12 meses: ${porcentaje(m.inflacionInteranual, 1)}`);
  if (m.rem?.proximos12m != null) filas.push(`- Inflación esperada para los próximos 12 meses (REM del BCRA, informe ${m.rem.informe}): ${porcentaje(m.rem.proximos12m, 1)}`);
  if (m.riesgoPais) filas.push(`- Riesgo país: ${numero(m.riesgoPais.valor, 0)} puntos (${fechaCorta(m.riesgoPais.fecha)})`);
  return filas.length > 0 ? `## Inflación y riesgo país\n${filas.join("\n")}` : `## Inflación y riesgo país\n${SIN}`;
}

function bloqueBonos(r: EntradaFoto["bonos"]): string {
  if (!r?.ok || r.data.bonos.length === 0) return `## Bonos en dólares\n${SIN}`;
  const filas = [...r.data.bonos]
    .sort((a, b) => a.duration - b.duration)
    .map((b) => `- ${b.ticker} (${b.ley === "Nueva York" ? "Global, ley Nueva York" : "Bonar, ley argentina"}, vence el ${fechaCorta(b.vencimiento)}): US$ ${numero(b.precioUsd)} por 100 · TIR ${porcentaje(b.tir)} · duration ${numero(b.duration, 1)} años${enElDia(b.variacion)}`);
  return `## Bonos en dólares (especie D) [${estado(r)}]\n${filas.join("\n")}`;
}

function bloqueAcciones(r: EntradaFoto["mercados"], merval: Merval | null): string {
  if (!r?.ok) return `## CEDEARs y acciones\n${SIN}`;
  const partes: string[] = [];
  if (merval) partes.push(`## Merval\n- ${numero(merval.puntos, 0)} puntos · ${delta(merval.variacion)} en el día en pesos${merval.variacionUsd !== null ? ` · ${delta(merval.variacionUsd)} en dólares` : ""} (a las ${hora(merval.hora)})`);
  const cedears = [...r.data.cedears].sort((a, b) => b.volumenArs - a.volumenArs).slice(0, 20);
  if (cedears.length > 0) {
    partes.push(`## Los 20 CEDEARs más operados, en pesos [${estado(r)}]\n${cedears.map((c) => `- ${c.ticker}${c.nombre ? ` (${c.nombre})` : ""}: ${pesos(c.precioArs)}${enElDia(c.variacion)}`).join("\n")}`);
  }
  const lider = r.data.acciones.filter((a) => a.panel === "líder").sort((a, b) => b.volumen - a.volumen);
  if (lider.length > 0) {
    partes.push(`## Acciones del panel líder, en pesos [${estado(r)}]\n${lider.map((a) => `- ${a.ticker}${a.nombre ? ` (${a.nombre})` : ""}: ${pesos(a.precio)}${enElDia(a.variacion)}`).join("\n")}`);
  }
  partes.push("Para otro ticker, o para la variación del último mes y del último año, usá buscar_activo.");
  return partes.join("\n\n");
}

function bloqueCripto(r: EntradaFoto["cripto"]): string {
  if (!r?.ok || r.data.length === 0) return `## Cripto\n${SIN}`;
  const filas = r.data
    .filter((c) => c.precioArs > 0 || (c.precioUsd ?? 0) > 0)
    .map((c) => {
      const precios = [c.precioArs > 0 ? pesos(c.precioArs) : null, c.precioUsd ? `US$ ${numero(c.precioUsd)}` : null].filter(Boolean).join(" · ");
      return `- ${c.simbolo} (${c.nombre}): ${precios}`;
    });
  if (filas.length === 0) return `## Cripto\n${SIN}`;
  return `## Cripto (mediana entre exchanges) [${estado(r)}]\n${filas.join("\n")}`;
}

export function armarFoto(e: EntradaFoto): string {
  const cuando = `${fechaLarga(e.ahora)}, ${hora(e.ahora)} (hora de Argentina)`;
  return [
    `# Foto del día de Rinde: ${cuando}`,
    "Entre corchetes, el estado de cada dato: En vivo, Demorado (con la hora) o Cierre (con la fecha). Tasas en porcentaje anual salvo la TEM (mensual).",
    bloqueDolar(e.dolar),
    bloquePesos(e.pesos),
    bloqueMacro(e.macro),
    bloqueBonos(e.bonos),
    bloqueAcciones(e.mercados, e.merval),
    bloqueCripto(e.cripto),
  ].join("\n\n");
}
