import { afterEach, describe, expect, it, vi } from "vitest";
import { barrasRanking, combinar, contra, ganancia, inflacionEnDias, periodoDe, rendimientoATasa, resumenCartera, variacionSemana } from "@/lib/informe/calculos";
import { diaCorto, diaLargo, finDeSemana, hora, rangoSemana } from "@/lib/informe/fechas";
import { graficoSvg } from "@/lib/informe/graficos";
import { mailInforme } from "@/lib/informe/mail";
import { htmlInforme } from "@/lib/informe/plantilla";
import { completar, numeroPermitido, numerosDe, pedidoParaClaude, redaccionAutomatica, revisar, type SalidaClaude } from "@/lib/informe/redaccion";
import type { ContenidoInforme } from "@/lib/informe/tipos";
import type { Noticia } from "@/lib/noticias";
import { autorizado, diaDe } from "@/lib/programado";

describe("período del informe", () => {
  it("el domingo resume de lunes a viernes de esa semana y anuncia la que viene", () => {
    expect(periodoDe("2026-12-20")).toEqual({ semana: "2026-12-20", lunes: "2026-12-14", hasta: "2026-12-19", proximoLunes: "2026-12-21" });
  });
  it("a mitad de semana (una prueba) resume lo que va de la semana", () => {
    expect(periodoDe("2026-12-16")).toEqual({ semana: "2026-12-20", lunes: "2026-12-14", hasta: "2026-12-15", proximoLunes: "2026-12-21" });
  });
});

describe("variación de la semana", () => {
  const serie = [
    { fecha: "2026-12-10", valor: 1600 },
    { fecha: "2026-12-11", valor: 1650 },
    { fecha: "2026-12-14", valor: 1660 },
    { fecha: "2026-12-18", valor: 1683 },
    { fecha: "2026-12-21", valor: 9999 },
  ];
  it("compara el último dato de la semana contra el último cierre anterior al lunes", () => {
    const v = variacionSemana(serie, { lunes: "2026-12-14", hasta: "2026-12-19" })!;
    expect(v.base.fecha).toBe("2026-12-11");
    expect(v.fin.fecha).toBe("2026-12-18");
    expect(v.variacion).toBeCloseTo(1683 / 1650 - 1, 10);
  });
  it("con feriados el lunes, la base sigue siendo el viernes anterior", () => {
    const v = variacionSemana(serie.filter((p) => p.fecha !== "2026-12-14"), { lunes: "2026-12-14", hasta: "2026-12-19" })!;
    expect(v.base.fecha).toBe("2026-12-11");
  });
  it("sin datos en la semana no inventa una variación", () => {
    expect(variacionSemana(serie.slice(0, 2), { lunes: "2026-12-14", hasta: "2026-12-19" })).toBeNull();
    expect(variacionSemana([], { lunes: "2026-12-14", hasta: "2026-12-19" })).toBeNull();
  });
  it("ignora valores inválidos y fechas con hora", () => {
    const v = variacionSemana([{ fecha: "2026-12-11T00:00:00Z", valor: 100 }, { fecha: "2026-12-15", valor: Number.NaN }, { fecha: "2026-12-16", valor: 110 }], { lunes: "2026-12-14", hasta: "2026-12-19" });
    expect(v?.variacion).toBeCloseTo(0.1, 10);
  });
});

describe("cuentas", () => {
  it("una tasa efectiva anual en días corridos", () => {
    expect(rendimientoATasa(0.3, 365)).toBeCloseTo(0.3, 12);
    expect(rendimientoATasa(0.3, 7)).toBeCloseTo(Math.pow(1.3, 7 / 365) - 1, 12);
  });
  it("la inflación de un mes llevada a 11 días (el ejemplo aprobado: 2,2 % → 0,8 %)", () => {
    expect(inflacionEnDias(0.022, 11)).toBeCloseTo(0.008, 3);
  });
  it("lo que ganás con $ 1.000.000 a 30 días (los números del ejemplo aprobado)", () => {
    expect(ganancia(1_000_000, 0.2415)).toBe(19849);
    expect(ganancia(1_000_000, 0.22)).toBe(18082);
    expect(ganancia(1_000_000, 0.2196)).toBe(18049);
  });
  it("combinar y comparar variaciones", () => {
    expect(combinar(0.1, 0.1)).toBeCloseTo(0.21, 12);
    expect(contra(0.015, 0.001)).toBeCloseTo(1.015 / 1.001 - 1, 12);
  });
});

describe("ranking de dónde rindió más", () => {
  it("ordena de mayor a menor, con el cero en el mismo lugar para todas las barras", () => {
    const b = barrasRanking([
      { id: "a", nombre: "A", variacion: 0.02 },
      { id: "b", nombre: "B", variacion: -0.04 },
      { id: "c", nombre: "C", variacion: 0.06 },
    ]);
    expect(b.map((x) => x.id)).toEqual(["c", "a", "b"]);
    expect(b[0]!.eje).toBeCloseTo(40, 6);
    expect(b[0]!.desde).toBeCloseTo(40, 6);
    expect(b[0]!.ancho).toBeCloseTo(60, 6);
    expect(b[2]!.desde + b[2]!.ancho).toBeCloseTo(40, 6);
  });
  it("si todo sube, el eje queda a la izquierda", () => {
    expect(barrasRanking([{ id: "a", nombre: "A", variacion: 0.01 }])[0]!.eje).toBe(0);
  });
});

describe("la cartera en la semana", () => {
  it("total y variación con las tenencias de hoy (lo que no tiene precio de antes cuenta sin cambios)", () => {
    const r = resumenCartera([
      { nombre: "GGAL", valorArs: 1100, variacion: 0.1 },
      { nombre: "Billetera", valorArs: 1000, variacion: null },
      { nombre: "Vacía", valorArs: 0, variacion: 0.5 },
    ])!;
    expect(r.total).toBe(2100);
    expect(r.variacion).toBeCloseTo(2100 / 2000 - 1, 12);
    expect(r.posiciones.map((p) => p.nombre)).toEqual(["GGAL", "Billetera"]);
  });
  it("sin posiciones, null", () => {
    expect(resumenCartera([])).toBeNull();
  });
});

describe("fechas en palabras", () => {
  it("rangos de la semana", () => {
    expect(rangoSemana("2026-12-14", "2026-12-18")).toBe("del 14 al 18 de diciembre de 2026");
    expect(rangoSemana("2026-11-30", "2026-12-04")).toBe("del 30 de noviembre al 4 de diciembre de 2026");
    expect(rangoSemana("2026-12-28", "2027-01-01")).toBe("del 28 de diciembre de 2026 al 1 de enero de 2027");
  });
  it("días y horas", () => {
    expect(diaLargo("2026-12-11")).toBe("viernes 11 de diciembre");
    expect(diaCorto("2026-12-15")).toBe("Mar 15");
    expect(hora("16:00")).toBe("16 h");
    expect(hora("10:30")).toBe("10:30");
    expect(finDeSemana("2026-12-14", "2026-12-15")).toBe("2026-12-15");
    expect(finDeSemana("2026-12-14", "2026-12-18")).toBe("2026-12-18");
  });
});

// ───────────────────────── Textos ─────────────────────────

const noticia = (n: number, extra: Partial<Noticia> = {}): Noticia => ({
  id: `https://medio.com/${n}`,
  titulo: `Noticia ${n} sobre el dólar`,
  resumen: `El dólar subió 2,7 % y cerró en $ 1.705 (nota ${n}).`,
  url: `https://medio.com/${n}`,
  fecha: "2026-12-15T15:00:00.000Z",
  medioId: "infobae",
  mercados: ["dolar"],
  mercadosEnTitulo: ["dolar"],
  tickers: [],
  tambienEn: [],
  relevancia: n,
  ...extra,
});

function contenido(extra: Partial<ContenidoInforme> = {}): ContenidoInforme {
  return {
    version: 1,
    semana: "2026-12-20",
    lunes: "2026-12-14",
    hasta: "2026-12-19",
    base: "2026-12-11",
    ultimo: "2026-12-18",
    generado: "2026-12-20T12:00:00.000Z",
    cifras: [
      { id: "mep", nombre: "Dólar MEP", valor: "$ 1.660,70", detalle: "+0,1 %", tono: "gana" },
      { id: "blue", nombre: "Dólar blue", valor: "$ 1.705", detalle: "+2,7 %", tono: "gana", destacada: true },
      { id: "riesgo", nombre: "Riesgo país", valor: "971 puntos", detalle: "+48 puntos", tono: "pierde" },
      { id: "merval", nombre: "Merval, en pesos", valor: "+6,4 %", detalle: "en la semana", tono: "gana" },
    ],
    notaCifras: "Variaciones contra el cierre del viernes 11 de diciembre.",
    graficos: {
      dolar: { titulo: "El dólar", formato: "pesos", desde: "2026-11-19", series: [{ nombre: "MEP", color: "#111110", puntos: [{ fecha: "2026-12-11", valor: 1650 }, { fecha: "2026-12-18", valor: 1660.7 }] }] },
      riesgo: { titulo: "Riesgo país", formato: "entero", desde: "2026-11-19", series: [{ nombre: "Riesgo", color: "#c2353a", puntos: [] }] },
      merval: { titulo: "Merval", formato: "porcentaje", desde: "2026-11-19", series: [{ nombre: "Merval", color: "#0b7a48", puntos: [] }] },
    },
    notaRanking: "Estimado.",
    ranking: barrasRanking([
      { id: "merval", nombre: "Merval", variacion: 0.064 },
      { id: "inflacion", nombre: "Inflación estimada", variacion: 0.008, referencia: true },
    ]),
    dias: 7,
    tasas: [{ tipo: "Plazo fijo", quien: "Banco <Uno>", detalle: "24,15 % TNA · 30 días", ganancia: 19849 }],
    agenda: [{ fecha: "2026-12-22", hora: "16:00", pais: "AR", titulo: "Inflación de noviembre", detalle: "INDEC" }],
    referencias: { mep: 0.001, plazoFijo: 0.004, inflacion: 0.005 },
    redaccion: { titulo: "El blue se despegó", bajada: "El blue subió 2,7 %.", destacado: "El blue quedó arriba.", resumenMail: "La semana.", noticias: [] },
    origenTexto: "claude",
    ...extra,
  };
}

describe("revisión de lo que escribe Claude", () => {
  const noticias = Array.from({ length: 8 }, (_, i) => noticia(i + 1));
  const { texto, ids } = pedidoParaClaude(contenido(), ["Diferencia entre el blue y el MEP: $ 44 (+2,7 %)."], noticias);
  const buena: SalidaClaude = {
    titulo: "El blue se despegó del MEP.",
    bajada: "El blue subió 2,7 % y quedó $ 44 arriba del MEP. El riesgo país cerró en 971 puntos, cerca de 1.000.",
    destacado: "El Merval subió 6,4 % en pesos.",
    resumenMail: "El blue subió 2,7 % en la semana.",
    noticias: [1, 2, 3, 4, 5].map((n) => ({ categoria: "Dólar" as const, titulo: `Título ${n}`, resumen: `El dólar cerró en $ 1.705 (nota ${n}).`, fuentes: [`n${n}`] })),
  };

  it("el pedido lleva las cifras y cada noticia con su id", () => {
    expect(texto).toContain("Dólar MEP: $ 1.660,70 (+0,1 %)");
    expect(texto).toContain("n1 · Infobae · Mar 15 · Noticia 1 sobre el dólar");
    expect(ids.get("n8")?.url).toBe("https://medio.com/8");
  });

  it("acepta un texto con cifras de los datos, redondeos y números de referencia", () => {
    const r = revisar(buena, texto, ids);
    expect(r.problemas).toEqual([]);
    expect(r.redaccion.titulo).toBe("El blue se despegó del MEP");
    expect(r.redaccion.noticias).toHaveLength(5);
    expect(r.redaccion.noticias![0]!.fuentes).toEqual([{ medio: "Infobae", url: "https://medio.com/1", fecha: "2026-12-15T15:00:00.000Z" }]);
  });

  it("rechaza cifras que no están en los datos", () => {
    const r = revisar({ ...buena, bajada: "El blue subió 3,9 % y llegó a $ 1.777." }, texto, ids);
    expect(r.redaccion.bajada).toBeUndefined();
    expect(r.problemas.join(" ")).toMatch(/3,9.*1\.777/);
  });

  it("rechaza lo que suena a consejo de inversión", () => {
    const r = revisar({ ...buena, destacado: "Aprovechá y comprá dólares antes de que suban." }, texto, ids);
    expect(r.redaccion.destacado).toBeUndefined();
    expect(r.problemas[0]).toMatch(/consejo/);
  });

  it("descarta noticias que citan ids que no existen o repetidos, y los links salen de nuestra lista", () => {
    const r = revisar({ ...buena, noticias: [...buena.noticias, { categoria: "Mundo", titulo: "Inventada", resumen: "Algo.", fuentes: ["n99", "https://falso.com"] }, { ...buena.noticias[0]!, titulo: "Repetida" }] }, texto, ids);
    expect(r.redaccion.noticias?.map((n) => n.titulo)).toEqual(["Título 1", "Título 2", "Título 3", "Título 4", "Título 5"]);
    expect(JSON.stringify(r.redaccion)).not.toContain("falso.com");
  });

  it("si quedan menos de tres noticias válidas, se usan las del armado automático", () => {
    const r = revisar({ ...buena, noticias: buena.noticias.slice(0, 2) }, texto, ids);
    expect(r.redaccion.noticias).toBeUndefined();
    const final = completar(r.redaccion, redaccionAutomatica(contenido(), noticias));
    expect(final.noticias.length).toBe(6);
    expect(final.titulo).toBe("El blue se despegó del MEP");
  });

  it("lee números en formato argentino", () => {
    expect(numerosDe("$ 1.660,70 y 2,7 % y 971")).toEqual([
      { valor: 1660.7, decimales: 2, crudo: "1.660,70" },
      { valor: 2.7, decimales: 1, crudo: "2,7" },
      { valor: 971, decimales: 0, crudo: "971" },
    ]);
    expect(numeroPermitido({ valor: 2.7, decimales: 1 }, [2.74])).toBe(true);
    expect(numeroPermitido({ valor: 1661, decimales: 0 }, [1660.7])).toBe(true);
    expect(numeroPermitido({ valor: 2.8, decimales: 1 }, [2.74])).toBe(false);
    expect(numeroPermitido({ valor: 15, decimales: 0 }, [])).toBe(true);
  });
});

describe("armado automático (sin Claude)", () => {
  it("usa las cifras de la semana y las noticias más citadas, con su título original", () => {
    const r = redaccionAutomatica(contenido(), [noticia(1), noticia(9, { titulo: "La más citada", tambienEn: [{ medioId: "ambito", url: "https://ambito.com/9" }] })]);
    expect(r.titulo).toBe("MEP +0,1 %, blue +2,7 % y Merval +6,4 %");
    expect(r.bajada).toContain("El dólar MEP subió 0,1 % y cerró en $ 1.660,70.");
    expect(r.bajada).toContain("El riesgo país terminó en 971 puntos.");
    expect(r.destacado).toBe("Merval fue lo que más rindió en la semana: +6,4 %.");
    expect(r.noticias[0]!.titulo).toBe("La más citada");
    expect(r.noticias[0]!.fuentes.map((f) => f.medio)).toEqual(["Infobae", "Ámbito"]);
  });
});

describe("PDF y mail", () => {
  const fuentes = { display: "AA", cuerpo: "BB", mono: "CC" };
  it("el HTML del PDF escapa los textos y tiene las cuatro páginas", () => {
    const html = htmlInforme(contenido({ redaccion: { titulo: "<script>x</script>", bajada: "b", destacado: "d", resumenMail: "r", noticias: [] } }), null, fuentes);
    expect(html).not.toContain("<script>x");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Banco &lt;Uno&gt;");
    expect(html.match(/<section class="pagina">/g)).toHaveLength(4);
    expect(html).toContain("Tu cartera, desde el próximo informe");
    expect(html).toContain("$ 19.849");
  });
  it("con cartera muestra el total y las comparaciones", () => {
    const html = htmlInforme(contenido(), { total: 12_480_000, variacion: 0.015, contraMep: 0.014, contraPlazoFijo: null, contraInflacion: 0.01, filas: [{ nombre: "GGAL", valor: 3_120_000, variacion: null }], proximos: "Vence: LECAP S30E7 el 30/1.", ideas: [] }, fuentes);
    expect(html).toContain("Tu cartera esta semana");
    expect(html).toContain("$ 12.480.000");
    expect(html).toContain("Contra el dólar MEP");
    expect(html).not.toContain("Contra el plazo fijo");
    expect(html).toContain("Vence: LECAP S30E7 el 30/1.");
  });
  it("el gráfico dibuja una línea por serie y sombrea la semana", () => {
    const svg = graficoSvg(contenido().graficos.dolar, { semanaDesde: "2026-12-14" });
    expect(svg.match(/<polyline/g)).toHaveLength(1);
    expect(svg).toContain('fill="#fff4cf"');
    expect(graficoSvg(contenido().graficos.riesgo, { semanaDesde: "2026-12-14" })).toContain("Sin datos suficientes");
  });
  it("el mail lleva el link de baja y no repite el aviso legal", () => {
    const m = mailInforme(contenido(), "https://www.donderinde.com.ar/mail/baja?t=abc");
    expect(m.asunto).toBe("El blue se despegó · Informe semanal Rinde Pro");
    expect(m.html).toContain("https://www.donderinde.com.ar/mail/baja?t=abc");
    expect(m.html).toContain("El informe completo va adjunto");
    expect(m.html).not.toMatch(/recomendaci[oó]n de inversi[oó]n/i);
    expect(m.texto).toContain("Dejar de recibir el informe: https://www.donderinde.com.ar/mail/baja?t=abc");
  });
});

describe("tu cartera en el informe", () => {
  const ideas = [{ titulo: "Tus $ 500.000 en Broker <X> podrían rendir más", cuenta: "Hoy no rinden nada.", enlace: { etiqueta: "Ver", href: "/pesos/billeteras" } }];
  const cartera = { total: 12_480_000, variacion: -0.015, contraMep: null, contraPlazoFijo: null, contraInflacion: null, filas: [{ nombre: "GGAL", valor: 3_120_000, variacion: null }], proximos: null, ideas };

  it("el mail muestra el total, la semana y las ideas; sin cartera, no aparece el bloque", () => {
    const con = mailInforme(contenido(), "https://x.com/baja", cartera);
    expect(con.html).toContain("Tu cartera esta semana");
    expect(con.html).toMatch(/\$\s12\.480\.000/);
    expect(con.html).toContain("Broker &lt;X&gt;");
    expect(con.texto).toContain("Tu cartera esta semana: $ 12.480.000");
    expect(con.asunto).not.toContain("12.480.000");
    expect(mailInforme(contenido(), "https://x.com/baja").html).not.toContain("Tu cartera esta semana");
  });

  it("el PDF suma las ideas y le deja lugar: menos eventos", () => {
    const agenda = Array.from({ length: 10 }, (_, i) => ({ fecha: "2026-12-22", hora: "16:00", pais: "AR" as const, titulo: `Evento ${i}`, detalle: "" }));
    const html = htmlInforme(contenido({ agenda }), cartera, { display: "AA", cuerpo: "BB", mono: "CC" });
    expect(html).toContain("Broker &lt;X&gt;");
    expect(html.match(/Evento \d/g)).toHaveLength(4);
  });
});

describe("rutas programadas", () => {
  afterEach(() => vi.unstubAllEnvs());
  const pedido = (headers: Record<string, string> = {}, url = "https://x.com/api/informe/enviar") => new Request(url, { method: "POST", headers });

  it("solo con el secreto de Vercel", () => {
    vi.stubEnv("CRON_SECRET", "un-secreto-largo-de-prueba");
    expect(autorizado(pedido({ authorization: "Bearer un-secreto-largo-de-prueba" }))).toBe(true);
    expect(autorizado(pedido({ authorization: "Bearer otro" }))).toBe(false);
    expect(autorizado(pedido())).toBe(false);
  });
  it("sin secreto, solo en la compu", () => {
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(autorizado(pedido())).toBe(false);
  });
  it("el día sale de la corrida programada, en hora argentina", () => {
    expect(diaDe(pedido({ "ce-vssscheduledat": "2026-12-20T13:00:00.000Z", "ce-id": "x" }))).toBe("2026-12-20");
    expect(diaDe(pedido({}, "https://x.com/api/informe/enviar?dia=2026-12-13"))).toBe("2026-12-13");
  });
});
