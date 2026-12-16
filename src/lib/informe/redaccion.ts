import { z } from "zod";
import type { Noticia } from "@/lib/noticias";
import { finDeSemana, diaCorto, rangoSemana } from "./fechas";
import { nombreMedio } from "./noticias";
import type { CategoriaNoticia, ContenidoInforme, NoticiaInforme, Redaccion } from "./tipos";

/**
 * Los textos del informe: lo que le pedimos a Claude, cómo revisamos lo que devuelve y el armado automático que se usa
 * si Claude no está disponible o lo que escribió no pasa la revisión. Puro (la llamada está en claude.ts).
 *
 * Reglas que se revisan en el código, no solo en el pedido:
 * - ninguna cifra que no esté en los datos que le pasamos (CLAUDE.md, regla 2: jamás inventar un valor);
 * - nada que suene a consejo de inversión (regla 7);
 * - cada noticia cita noticias reales de la lista, por id: los links salen de nuestra lista, nunca de Claude.
 */

export const CATEGORIAS = ["Gobierno", "Dólar", "Tasas", "Bonos", "Acciones", "Cripto", "Economía", "Mundo"] as const satisfies readonly CategoriaNoticia[];

export const SalidaClaude = z.object({
  titulo: z.string().describe("Título del informe: lo más importante de la semana, en una frase de hasta 70 caracteres. Sin punto final."),
  bajada: z.string().describe("Dos o tres oraciones (hasta 400 caracteres) que cuentan la semana con las cifras principales."),
  destacado: z.string().describe("Una sola oración (hasta 180 caracteres) con el dato más llamativo de la semana."),
  resumenMail: z.string().describe("Una línea (hasta 140 caracteres) para la vista previa del mail."),
  noticias: z
    .array(
      z.object({
        categoria: z.enum(CATEGORIAS),
        titulo: z.string().describe("Título propio, claro, de hasta 80 caracteres. Sin punto final."),
        resumen: z.string().describe("Dos o tres oraciones propias (hasta 320 caracteres) con lo que importa para el ahorrista."),
        fuentes: z.array(z.string()).describe("Los ids de la lista (por ejemplo n12) de las noticias que usaste. De una a tres."),
      }),
    )
    .describe("Entre cinco y seis noticias, de la más importante a la menos importante."),
});
export type SalidaClaude = z.infer<typeof SalidaClaude>;

export const SISTEMA = `Sos el editor del informe semanal de Rinde, un sitio argentino de finanzas personales para ahorristas e inversores comunes: gente que tiene pesos en una billetera, compra dólares, hace plazos fijos y, a veces, invierte en bonos, acciones o CEDEARs.

Escribís en español rioplatense, con voseo, claro y directo, como alguien que sabe de finanzas y lo explica sin vueltas. Frases cortas. Si usás un término técnico, que se entienda por el contexto. Sin adjetivos exagerados ("histórico", "explosivo", "desplome", "sangría") salvo que los datos lo muestren, sin signos de exclamación, sin emojis, sin preguntas retóricas.

Reglas que no se rompen:
1. Usá solo las cifras que aparecen en los datos y en las noticias, escritas igual (formato argentino: $ 1.660,70; 2,7 %; 971 puntos). No hagas cuentas propias: si necesitás una diferencia, ya está calculada en los datos. Si algo no está en los datos, no lo digas.
2. No des consejos de inversión. Nada de "comprá", "vendé", "conviene", "es momento de", "aprovechá". Contás lo que pasó y comparás.
3. Las noticias se resumen con tus palabras, a partir del título y el extracto de cada medio, sin agregar hechos ni cifras que no estén ahí. Cada una cita, por id, las noticias de la lista que usaste. Si varias notas cuentan lo mismo, van juntas en una sola.
4. Elegí noticias que le importen a quien ahorra o invierte en Argentina: dólar, tasas, inflación, bonos, acciones, el Banco Central, el Gobierno y la economía, y lo de afuera solo si mueve a la Argentina. No elijas notas de cotización del día ("a cuánto cotiza el dólar hoy") ni de interés general.

Así se ve una buena semana escrita (es un ejemplo de tono, no uses sus cifras):
- Título: El blue se despegó y el riesgo país volvió a subir
- Bajada: El blue subió 2,7 % y quedó $ 44 arriba del MEP. Los dólares financieros casi no se movieron. El riesgo país volvió a acercarse a 1.000 puntos y las acciones argentinas subieron 6,4 % en pesos.
- Destacado: El blue quedó 2,7 % arriba del MEP, la diferencia más grande del mes. El viernes anterior estaban casi iguales.
- Noticia: "Faltan pesos y las tasas no bajan" — Con poca liquidez en la plaza, las tasas en pesos siguen altas y los bonos que ajustan por inflación (CER) rinden más. El Gobierno discute con las empresas por los pesos que necesitan.`;

/** El pedido con los datos de la semana y la lista de noticias (cada una con su id). */
export function pedidoParaClaude(c: Omit<ContenidoInforme, "redaccion" | "origenTexto" | "generado">, contexto: readonly string[], noticias: readonly Noticia[]): { texto: string; ids: Map<string, Noticia> } {
  const ids = new Map(noticias.map((n, i) => [`n${i + 1}`, n] as const));
  const semana = rangoSemana(c.lunes, finDeSemana(c.lunes, c.ultimo));
  const lineas = [
    `Semana ${semana}.${c.base ? ` Las variaciones son contra el cierre anterior a la semana.` : ""}`,
    "",
    "LOS NÚMEROS DE LA SEMANA",
    ...c.cifras.map((x) => `- ${x.nombre}: ${x.valor}${x.detalle ? ` (${x.detalle})` : ""}`),
    c.notaCifras,
    "",
    "DÍA A DÍA Y DIFERENCIAS",
    ...contexto.map((l) => `- ${l}`),
    "",
    "DÓNDE RINDIÓ MÁS LA PLATA EN LA SEMANA (de mayor a menor)",
    ...c.ranking.map((f) => `- ${f.nombre}${f.detalle ? ` (${f.detalle})` : ""}: ${fmtDelta(f.variacion)}${f.referencia ? " ← referencia" : ""}`),
    c.notaRanking,
    "",
    "LO QUE VIENE LA SEMANA QUE VIENE",
    ...(c.agenda.length ? c.agenda.map((a) => `- ${diaCorto(a.fecha)}${a.hora ? ` ${a.hora}` : ""}: ${a.titulo}${a.detalle ? ` (${a.detalle})` : ""}`) : ["- Sin datos de la agenda."]),
    "",
    "NOTICIAS DE LA SEMANA (id · medio · día · título — extracto)",
    ...[...ids].map(([id, n]) => `${id} · ${[nombreMedio(n.medioId), ...n.tambienEn.map((t) => nombreMedio(t.medioId))].join(", ")} · ${diaCorto(n.fecha.slice(0, 10))} · ${n.titulo}${n.resumen ? ` — ${n.resumen}` : ""}`),
    "",
    "Escribí el título, la bajada, el destacado, la línea del mail y elegí entre cinco y seis noticias.",
  ];
  return { texto: lineas.join("\n"), ids };
}

const fmtDelta = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${(Math.abs(x) * 100).toFixed(1).replace(".", ",")} %`;

// ───────────────────────── Revisión ─────────────────────────

// Con límites de palabra que entienden tildes (\b de JavaScript no las ve como letras).
const CONSEJO = /(?<!\p{L})(comprá|vendé|invertí|aprovechá|pasate|sumate|recomendamos|te recomiendo|te conviene|les conviene|es momento de (comprar|vender|invertir)|conviene (comprar|vender|invertir|pasarse))(?!\p{L})/iu;

/** Los números de un texto, como valor ("1.660,70" → 1660.7) y con cuántos decimales se escribieron. */
export function numerosDe(texto: string): { valor: number; decimales: number; crudo: string }[] {
  const salida: { valor: number; decimales: number; crudo: string }[] = [];
  for (const m of texto.matchAll(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g)) {
    const crudo = m[0];
    const [entero = "", dec = ""] = crudo.split(",");
    salida.push({ valor: Number(`${entero.replace(/\./g, "")}.${dec || "0"}`), decimales: dec.length, crudo });
  }
  return salida;
}

/**
 * ¿Este número sale de los datos? Vale igual, redondeado a los decimales con que se escribió, o como número redondo de
 * referencia ("cerca de 1.000 puntos") si hay un dato a menos de 6 %. Los números chicos (días, cantidades) y los años
 * también valen.
 */
export function numeroPermitido(n: { valor: number; decimales: number }, permitidos: readonly number[]): boolean {
  if (n.decimales === 0 && n.valor <= 31) return true;
  if (n.decimales === 0 && n.valor >= 2000 && n.valor <= 2100) return true;
  const factor = 10 ** n.decimales;
  if (permitidos.some((p) => Math.round(p * factor) === Math.round(n.valor * factor) || Math.trunc(p * factor) === Math.round(n.valor * factor))) return true;
  if (n.decimales === 0 && n.valor % 100 === 0 && n.valor >= 100) return permitidos.some((p) => Math.abs(p - n.valor) / n.valor < 0.06);
  return false;
}

export type Revision = { redaccion: Partial<Redaccion>; problemas: string[] };

const LIMITES = { titulo: 80, bajada: 440, destacado: 200, resumenMail: 160, tituloNoticia: 90, resumenNoticia: 360 };

/** Revisa lo que escribió Claude. Devuelve lo que pasó la revisión y la lista de problemas (para pedir una corrección). */
export function revisar(salida: SalidaClaude, pedido: string, ids: ReadonlyMap<string, Noticia>): Revision {
  const permitidos = numerosDe(pedido).map((n) => n.valor);
  const problemas: string[] = [];
  const texto = (campo: string, valor: string, max: number): string | undefined => {
    const limpio = valor.replace(/\s+/g, " ").trim();
    const fallas: string[] = [];
    if (!limpio) fallas.push("está vacío");
    if (limpio.length > max) fallas.push(`tiene ${limpio.length} caracteres y el máximo es ${max}`);
    if (CONSEJO.test(limpio)) fallas.push("suena a consejo de inversión");
    const raros = numerosDe(limpio).filter((n) => !numeroPermitido(n, permitidos)).map((n) => n.crudo);
    if (raros.length) fallas.push(`usa cifras que no están en los datos (${raros.join(", ")})`);
    if (fallas.length) {
      problemas.push(`${campo}: ${fallas.join("; ")}.`);
      return undefined;
    }
    return campo.startsWith("El título") ? limpio.replace(/\.$/, "") : limpio;
  };

  const r: Partial<Redaccion> = {};
  r.titulo = texto("El título", salida.titulo, LIMITES.titulo);
  r.bajada = texto("La bajada", salida.bajada, LIMITES.bajada);
  r.destacado = texto("El destacado", salida.destacado, LIMITES.destacado);
  r.resumenMail = texto("La línea del mail", salida.resumenMail, LIMITES.resumenMail);

  const usadas = new Set<string>();
  const noticias: NoticiaInforme[] = [];
  salida.noticias.forEach((n, i) => {
    const fuentes = [...new Set(n.fuentes.map((f) => f.trim()))].filter((f) => ids.has(f) && !usadas.has(f)).slice(0, 3);
    if (!fuentes.length) {
      problemas.push(`La noticia ${i + 1} no cita ningún id válido de la lista.`);
      return;
    }
    const titulo = texto(`El título de la noticia ${i + 1}`, n.titulo, LIMITES.tituloNoticia);
    const resumen = texto(`El resumen de la noticia ${i + 1}`, n.resumen, LIMITES.resumenNoticia);
    if (!titulo || !resumen) return;
    fuentes.forEach((f) => usadas.add(f));
    noticias.push({ categoria: n.categoria, titulo, resumen, fuentes: [...new Map(fuentes.flatMap((f) => fuentesDe(ids.get(f)!)).map((x) => [x.medio, x])).values()].slice(0, 3) });
  });
  if (noticias.length < 3) problemas.push(`Hacen falta al menos tres noticias válidas y quedaron ${noticias.length}.`);
  else r.noticias = noticias.slice(0, 6);
  return { redaccion: r, problemas };
}

/** Los links de una noticia: el medio que la publicó y los demás que la cubrieron (sin repetir medio). */
function fuentesDe(n: Noticia): NoticiaInforme["fuentes"] {
  const todas = [{ medio: nombreMedio(n.medioId), url: n.url, fecha: n.fecha }, ...n.tambienEn.map((t) => ({ medio: nombreMedio(t.medioId), url: t.url, fecha: n.fecha }))];
  return [...new Map(todas.map((f) => [f.medio, f])).values()];
}

// ───────────────────────── Armado automático ─────────────────────────

const CATEGORIA_DE_MERCADO: Record<string, CategoriaNoticia> = { dolar: "Dólar", tasas: "Tasas", bonos: "Bonos", acciones: "Acciones", cripto: "Cripto", economia: "Economía" };

const sube = (x: number, si: string, no: string, igual = "casi no se movió") => (Math.abs(x) < 0.0005 ? igual : x > 0 ? si : no);

/**
 * Los textos sin Claude: con las mismas cifras y las noticias más citadas por los medios, con su título original.
 * Es lo que sale si la API no responde o si lo que escribió no pasó la revisión dos veces.
 */
export function redaccionAutomatica(c: Omit<ContenidoInforme, "redaccion" | "origenTexto" | "generado">, noticias: readonly Noticia[]): Redaccion {
  const cifra = (id: string) => c.cifras.find((x) => x.id === id);
  const semana = rangoSemana(c.lunes, finDeSemana(c.lunes, c.ultimo)).replace(/ de \d{4}$/, "");
  const frases: string[] = [];
  const mep = cifra("mep");
  const blue = cifra("blue");
  const riesgo = cifra("riesgo");
  const merval = cifra("merval");
  const variacion = (detalle: string | null) => Number((detalle ?? "0").replace("−", "-").replace(/[^\d,-]/g, "").replace(",", ".")) / 100;
  if (mep) frases.push(`El dólar MEP ${sube(variacion(mep.detalle), `subió ${mep.detalle?.replace("+", "")}`, `bajó ${mep.detalle?.replace("−", "")}`)} y cerró en ${mep.valor}.`);
  if (blue) frases.push(`El blue ${sube(variacion(blue.detalle), `subió ${blue.detalle?.replace("+", "")}`, `bajó ${blue.detalle?.replace("−", "")}`)} y quedó en ${blue.valor}.`);
  if (riesgo) frases.push(`El riesgo país terminó en ${riesgo.valor}.`);
  if (merval) frases.push(`El Merval ${sube(variacion(merval.valor), `subió ${merval.valor.replace("+", "")}`, `bajó ${merval.valor.replace("−", "")}`)} en pesos.`);

  const primero = c.ranking.find((f) => !f.referencia);
  const destacado = primero ? `${primero.nombre} fue lo que más rindió en la semana: ${fmtDelta(primero.variacion)}.` : `La semana ${semana}, en números.`;

  const elegidas = [...noticias].sort((a, b) => b.relevancia - a.relevancia || b.fecha.localeCompare(a.fecha)).slice(0, 6);
  // Sin Claude el título son las cifras: "MEP +0,4 %, blue +2,1 % y Merval +4,3 %" (el rango de fechas ya va arriba).
  const partes = [mep?.detalle && `MEP ${mep.detalle}`, blue?.detalle && `blue ${blue.detalle}`, merval && `Merval ${merval.valor}`].filter((x): x is string => Boolean(x));
  const titulo = partes.length > 1 ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}` : `La semana ${semana}`;
  return {
    titulo,
    bajada: frases.join(" ") || "Los números de la semana, las noticias que importan y lo que viene.",
    destacado,
    resumenMail: frases.slice(0, 2).join(" ") || `Lo que pasó la semana ${semana} y lo que viene.`,
    noticias: elegidas.map((n) => ({
      categoria: CATEGORIA_DE_MERCADO[n.mercadosEnTitulo[0] ?? n.mercados[0] ?? "economia"] ?? "Economía",
      titulo: n.titulo,
      resumen: n.resumen,
      fuentes: fuentesDe(n).slice(0, 3),
    })),
  };
}

/** Junta lo que pasó la revisión con el armado automático para lo que falta. */
export function completar(parcial: Partial<Redaccion>, automatica: Redaccion): Redaccion {
  return {
    titulo: parcial.titulo ?? automatica.titulo,
    bajada: parcial.bajada ?? automatica.bajada,
    destacado: parcial.destacado ?? automatica.destacado,
    resumenMail: parcial.resumenMail ?? automatica.resumenMail,
    noticias: parcial.noticias ?? automatica.noticias,
  };
}

