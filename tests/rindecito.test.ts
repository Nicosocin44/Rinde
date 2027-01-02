import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DatosPesos } from "@/lib/data/servicios/pesos";
import type { BonoUsd, CotizacionDolar, Envelope, OpcionPesos } from "@/lib/data/types";
import { dolares, mesAnio, pesos, porcentaje } from "@/lib/format";
import { aplicarEvento } from "@/lib/rindecito/cliente";
import { firmaValida, firmar } from "@/lib/rindecito/firma";
import { bloques, pedazos, rutaValida } from "@/lib/rindecito/formato";
import { armarFoto, type EntradaFoto } from "@/lib/rindecito/foto";
import type { LugarConTasa } from "@/lib/metas/donde";
import { ESQUEMAS, HERRAMIENTAS, calcularGanancia, calcularMeta, convertirMoneda, interesCompuesto } from "@/lib/rindecito/herramientas";
import { FUERA_DE_TEMA, PAGINAS, RINDECITO, instrucciones } from "@/lib/rindecito/reglas";

const sobre = <T>(data: T, status: Envelope<T>["status"] = "live"): { ok: true } & Envelope<T> => ({
  ok: true,
  data,
  source: [],
  asOf: "2026-12-18T16:30:00-03:00",
  fetchedAt: "2026-12-18T16:30:00-03:00",
  status,
});

const opcion = (id: string, tea: number, extra: Partial<OpcionPesos> = {}): OpcionPesos => ({
  id,
  nombre: id,
  proveedorId: id,
  tipo: "billetera",
  tna: tea * 0.85,
  tea,
  tem: tea / 13,
  plazoDias: null,
  liquidez: "inmediata",
  tope: null,
  condicionEspecial: false,
  garantia: "Sin garantía",
  riesgo: "bajo",
  asOf: "2026-12-18",
  fuenteId: "argentinadatos",
  ...extra,
});

// La fecha lleva el año solo si no es el actual: se fija el día para que la prueba valga cualquier año.
beforeAll(() => void vi.useFakeTimers({ now: new Date("2026-12-18T12:00:00-03:00"), toFake: ["Date"] }));
afterAll(() => void vi.useRealTimers());

describe("Rindecito · reglas", () => {
  it("usa un modelo que no es Opus (pedido de Nico) y tiene topes", () => {
    expect(RINDECITO.modelo).toBe("claude-haiku-5-5");
    expect(RINDECITO.preguntasPorDia).toBe(10);
    expect(RINDECITO.largoPregunta).toBe(400);
  });

  it("las instrucciones traen la respuesta fija para lo que no es de Rinde y la regla de no recomendar", () => {
    const t = instrucciones();
    expect(t).toContain(FUERA_DE_TEMA);
    expect(t).toMatch(/Nunca digas "comprá", "vendé"/);
    expect(t).toMatch(/valen para toda la conversación/);
    // El historial le llega sin las llamadas a herramientas: sin esta línea "corregía" cuentas que estaban bien.
    expect(t).toMatch(/No las corrijas ni las pongas en duda/);
    // Siempre iguales y sin los datos del día: así la caché las reusa entre preguntas.
    expect(instrucciones()).toBe(t);
    expect(t).not.toContain("Foto del día");
  });

  it("cada página que puede nombrar existe en el sitio", () => {
    for (const ruta of Object.keys(PAGINAS)) {
      expect(existsSync(join(__dirname, "..", "src", "app", "(site)", ...ruta.split("/").filter(Boolean), "page.tsx")), ruta).toBe(true);
    }
  });
});

describe("Rindecito · foto del día", () => {
  const base: EntradaFoto = { ahora: new Date("2026-12-18T19:30:00Z"), dolar: null, pesos: null, macro: null, bonos: null, mercados: null, cripto: null, merval: null };

  it("sin datos, cada bloque lo dice (no inventa nada)", () => {
    const foto = armarFoto(base);
    expect(foto).toContain("18 de diciembre");
    expect(foto).toContain("16:30");
    expect(foto.match(/Sin datos en este momento/g)?.length).toBe(6);
  });

  it("el dólar va con compra, venta, variación, brecha y estado", () => {
    const mep = { id: "mep", nombre: "MEP", descripcion: "", compra: 1180, venta: 1190.5, variacion: 0.0123, brecha: 0.05, serie: [], asOf: "" } as CotizacionDolar;
    const foto = armarFoto({ ...base, dolar: sobre([mep]) });
    expect(foto).toContain(`## Dólar [En vivo]`);
    expect(foto).toContain(`MEP: compra ${pesos(1180)} · venta ${pesos(1190.5)}`);
    expect(foto).toContain("brecha 5,0");
  });

  it("las tasas comparables van de mayor a menor TEA y las con condiciones, aparte", () => {
    const datos = {
      opciones: [opcion("Billetera A", 0.3), opcion("Cuenta con requisitos", 0.5, { condicionEspecial: true, condicion: "plan sueldo" }), opcion("Fondo B", 0.34, { tipo: "fci" })],
      plazosFijos: [],
      fondos: [],
      cauciones: { lista: [], vigente: false, ultimaRueda: null, fuente: null },
      curva: { letras: [], ajuste: [], liquidacion: "2026-12-21" },
      estados: { cuentas: { ok: true, asOf: null }, fondos: { ok: true, asOf: null }, plazosFijos: { ok: true, asOf: null }, cauciones: { ok: true, asOf: null }, lecaps: { ok: true, asOf: null } },
    } as DatosPesos;
    const foto = armarFoto({ ...base, pesos: sobre(datos) });
    const ranking = foto.slice(foto.indexOf("## Dónde rinden"), foto.indexOf("## Tasas con condiciones"));
    expect(ranking.indexOf("Fondo B")).toBeLessThan(ranking.indexOf("Billetera A"));
    expect(ranking).not.toContain("Cuenta con requisitos");
    expect(foto).toContain("Cuenta con requisitos: TNA");
    expect(foto).toContain("condición: plan sueldo");
  });

  it("los bonos van de menor a mayor duration", () => {
    const bono = (ticker: string, duration: number) => ({ ticker, nombre: ticker, ley: "Nueva York", vencimiento: "2030-07-09", precioUsd: 60, tir: 0.1, duration, variacion: null }) as BonoUsd;
    const foto = armarFoto({ ...base, bonos: sobre({ bonos: [bono("GD35", 6), bono("GD30", 2)] }, "close") });
    expect(foto.indexOf("GD30")).toBeLessThan(foto.indexOf("GD35"));
    expect(foto).toMatch(/\[Cierre del 18\sdic\]/);
  });
});

describe("Rindecito · herramientas (golden, a mano)", () => {
  it("calcular_ganancia: TEA 30 % y TNA 30 % de plazo fijo, $ 1.000.000 a 30 días", () => {
    const r = calcularGanancia({
      monto: 1_000_000,
      dias: 30,
      opciones: [
        { nombre: "Billetera", tasa: 30, tipo: "tea" },
        { nombre: "Plazo fijo", tasa: 30, tipo: "tna" },
      ],
    });
    // 1.000.000 × 0,30 × 30 / 365 = 24.657,53 · 1.000.000 × (1,30^(30/365) − 1) = 21.798,37
    expect(r.opciones.map((o) => o.nombre)).toEqual(["Plazo fijo", "Billetera"]);
    expect(r.opciones[0]!.ganancia).toBe(pesos(24657.53));
    expect(r.opciones[1]!.ganancia).toBe(pesos(21798.37));
    expect(r.opciones[1]!.diferencia_con_la_que_mas_rinde).toBe(pesos(2859.16));
    expect(r.opciones[0]!.monto_final).toBe(pesos(1024657.53));
  });

  it("calcular_ganancia: con tope, rinde solo hasta el tope", () => {
    const r = calcularGanancia({ monto: 2_000_000, dias: 30, opciones: [{ nombre: "Cuenta", tasa: 35, tipo: "tea", tope: 500_000 }] });
    // 500.000 × (1,35^(30/365) − 1) = 12.486,43
    expect(r.opciones[0]!.ganancia).toBe(pesos(12486.43));
  });

  it("interes_compuesto: TEM 2 % por 12 meses, con y sin aporte", () => {
    // 100.000 × 1,02^(365/30) = 127.243,45 (meses de 30 días sobre un año de 365, como en la calculadora)
    expect(interesCompuesto({ capital_inicial: 100_000, aporte_mensual: 0, tasa: 2, tipo: "tem", meses: 12 }).monto_final).toBe(pesos(127243.45));
    // 12 aportes de 10.000 al final de cada mes a i = 1,02^(365/360) − 1
    const r = interesCompuesto({ capital_inicial: 0, aporte_mensual: 10_000, tasa: 2, tipo: "tem", meses: 12 });
    expect(r.monto_final).toBe(pesos(134332.71));
    expect(r.total_aportado).toBe(pesos(120000));
    expect(r.intereses).toBe(pesos(14332.71));
  });

  it("convertir_moneda: de pesos a dólares con la venta y de dólares a pesos con la compra", () => {
    const mep = { id: "mep", nombre: "MEP", compra: 1180, venta: 1200 } as CotizacionDolar;
    expect(convertirMoneda({ monto: 118_000, de: "ARS", dolar: "mep" }, mep).resultado).toBe(dolares(98.33));
    expect(convertirMoneda({ monto: 1000, de: "USD", dolar: "mep" }, mep).resultado).toBe(pesos(1_180_000));
    expect(convertirMoneda({ monto: 1000, de: "USD", dolar: "mep" }, undefined)).toHaveProperty("error");
  });

  it("los esquemas rechazan entradas raras", () => {
    expect(ESQUEMAS.buscar_activo.safeParse({ ticker: "GGAL" }).success).toBe(true);
    expect(ESQUEMAS.buscar_activo.safeParse({ ticker: "../../etc" }).success).toBe(false);
    expect(ESQUEMAS.calcular_ganancia.safeParse({ monto: 1000, dias: 30, opciones: [] }).success).toBe(false);
    expect(ESQUEMAS.calcular_ganancia.safeParse({ monto: -5, dias: 30, opciones: [{ nombre: "x", tasa: 30, tipo: "tea" }] }).success).toBe(false);
    expect(ESQUEMAS.interes_compuesto.safeParse({ capital_inicial: 1, aporte_mensual: 1, tasa: 2, tipo: "tem", meses: 9999 }).success).toBe(false);
  });

  it("cada herramienta declarada tiene su esquema y streaming de la entrada", () => {
    expect(HERRAMIENTAS.map((h) => h.name).sort()).toEqual(Object.keys(ESQUEMAS).sort());
    for (const h of HERRAMIENTAS) expect(h.eager_input_streaming).toBe(true);
  });
});

describe("Rindecito · firma de las respuestas", () => {
  it("solo vale para el mismo texto y la misma persona", () => {
    const f = firmar("clave", "u1", "Hola");
    expect(firmaValida("clave", "u1", "Hola", f)).toBe(true);
    expect(firmaValida("clave", "u1", "Hola!", f)).toBe(false);
    expect(firmaValida("clave", "u2", "Hola", f)).toBe(false);
    expect(firmaValida("otra", "u1", "Hola", f)).toBe(false);
    expect(firmaValida("clave", "u1", "Hola", "x")).toBe(false);
  });
});

describe("Rindecito · formato de las respuestas", () => {
  it("negrita, listas y párrafos", () => {
    const b = bloques("Con **$ 1.000.000** a 30 días:\n- En A ganás $ 24.000\n- En B, $ 26.000\n\nMirá /pesos/simulador.");
    expect(b[0]).toEqual({ tipo: "parrafo", pedazos: [{ tipo: "texto", texto: "Con " }, { tipo: "negrita", texto: "$\u00a01.000.000" }, { tipo: "texto", texto: " a 30 días:" }] });
    expect(b[1]).toMatchObject({ tipo: "lista", ordenada: false, items: [[{ texto: "En A ganás $\u00a024.000" }], [{ texto: "En B, $\u00a026.000" }]] });
    expect(b[2]).toEqual({ tipo: "parrafo", pedazos: [{ tipo: "texto", texto: "Mirá " }, { tipo: "ruta", ruta: "/pesos/simulador" }, { tipo: "texto", texto: "." }] });
  });

  it("solo vuelve link las rutas que existen", () => {
    expect(rutaValida("/pesos/lecaps")).toBe(true);
    expect(rutaValida("/activo/BRK.B")).toBe(true);
    expect(rutaValida("/admin")).toBe(false);
    expect(pedazos("Andá a /activo/GGAL.")).toEqual([{ tipo: "texto", texto: "Andá a " }, { tipo: "ruta", ruta: "/activo/GGAL" }, { tipo: "texto", texto: "." }]);
    expect(pedazos("TNA/TEA y 1/2")).toEqual([{ tipo: "texto", texto: "TNA/TEA y 1/2" }]);
    expect(pedazos("mirá https://x.com/dolar")).toEqual([{ tipo: "texto", texto: "mirá https://x.com/dolar" }]);
  });

  it("una negrita a medio escribir no muestra los asteriscos", () => {
    expect(pedazos("Ganás **$ 24.")).toEqual([{ tipo: "texto", texto: "Ganás $\u00a024." }]);
  });

  it("los eventos del streaming arman el texto", () => {
    let t = aplicarEvento("", { t: "Hola" });
    t = aplicarEvento(t, { t: " mundo" });
    expect(t).toBe("Hola mundo");
    expect(aplicarEvento(t, { r: 6 })).toBe("Hola");
    expect(aplicarEvento(t, { fin: true, texto: "Final", firma: "f", quedan: 3 })).toBe("Final");
  });
});

describe("Rindecito · espacios duros", () => {
  it("el signo de pesos y el de porcentaje no se separan de la cifra", async () => {
    const { espaciosDuros } = await import("@/lib/rindecito/formato");
    expect(espaciosDuros("ganás $ 20.721 y US$ 5 al 24,5 %")).toBe("ganás $\u00a020.721 y US$\u00a05 al 24,5\u00a0%");
    expect(espaciosDuros("cuesta $ − nada")).toBe("cuesta $\u00a0− nada");
  });
});

describe("Rindecito · calcular_meta (golden, a mano)", () => {
  const lugar = { tipo: "fci", plazoDias: null, condicion: null } as const;
  const supuestos = {
    inflacionMensual: 0.02,
    lugares: [
      { ...lugar, id: "fci:mercado-fondo", nombre: "Mercado Pago · Mercado Fondo", tea: 0.3, grupo: "billetera", proveedorId: "mercadopago", tope: null },
      { ...lugar, id: "fci:cocos-ahorro", nombre: "Cocos · Cocos Ahorro", tea: 0.25, grupo: "broker", proveedorId: "cocos", tope: 1_000_000 },
      { ...lugar, id: "caucion:7@cocos", nombre: "Cocos · Caución a 7 días", tea: 0.24, tipo: "caucion", grupo: "broker", proveedorId: "cocos", tope: null },
    ] satisfies LugarConTasa[],
  };
  const hoy = "2026-12-20";

  it("en pesos: $ 1.200.000 en 2 meses, con $ 300.000 juntados, inflación 2 % mensual y TEA 30 %", () => {
    const r = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, ahorrado: 300_000, lugar: "mercadopago" }, supuestos, hoy);
    if ("error" in r) throw new Error(r.error);
    // Cuesta en 2 meses: 1.200.000 × 1,02² = 1.248.480. Sin invertir: (1.248.480 − 300.000) / 2 = 474.240.
    expect(r.cuesta_en_esa_fecha).toBe(pesos(1_248_480, 0));
    expect(r.por_mes_sin_invertir).toBe(pesos(474_240, 0));
    // i = 1,30^(1/12) − 1 = 0,0221044. (1.248.480 − 300.000 × 1,30^(1/6)) / ((1,30^(1/6) − 1) / i) = 935.070,74 / 2,0221044 = 462.424,55.
    expect(r.en_su_lugar).toHaveLength(1);
    expect(r.en_su_lugar?.[0]).toMatchObject({ lugar: "Mercado Pago (Mercado Fondo)", por_mes: pesos(462_425, 0), total_que_pone: pesos(1_224_849, 0), lo_que_rinde: pesos(23_631, 0) });
    expect(r.falta).toBeUndefined();
    expect(r.para).toBe(mesAnio("2027-02-20"));
  });

  it("si no dijo dónde pone la plata, no supone nada: cuenta sin invertir y pide el lugar", () => {
    const r = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, ahorrado: 300_000 }, supuestos, hoy);
    if ("error" in r) throw new Error(r.error);
    expect(r.por_mes_sin_invertir).toBe(pesos(474_240, 0));
    expect(r.en_su_lugar).toBeUndefined();
    expect(r.falta).toContain("No dijo dónde");
  });

  it("si no tenemos la tasa de su lugar, la pide y no usa la de otro; con la que da la persona, calcula", () => {
    const sin = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, lugar: "Personal Pay" }, supuestos, hoy);
    if ("error" in sin) throw new Error(sin.error);
    expect(sin.en_su_lugar).toBeUndefined();
    expect(sin.falta).toContain("Personal Pay");

    const con = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, ahorrado: 300_000, lugar: "Personal Pay", tasa: 30, tipo_tasa: "tea" }, supuestos, hoy);
    if ("error" in con) throw new Error(con.error);
    expect(con.en_su_lugar?.[0]).toMatchObject({ lugar: "Personal Pay", por_mes: pesos(462_425, 0) });
    // Sin aclarar es TNA: 30 % TNA capitalizada por día = 34,97 % TEA.
    const tna = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, lugar: "Personal Pay", tasa: 30 }, supuestos, hoy);
    if ("error" in tna) throw new Error(tna.error);
    expect(tna.en_su_lugar?.[0]?.tea).toBe(porcentaje(0.34969, 1));
  });

  it("un broker con varias opciones las devuelve todas, con su comisión y su tope avisados", () => {
    const r = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, lugar: "Cocos" }, supuestos, hoy);
    if ("error" in r) throw new Error(r.error);
    expect(r.en_su_lugar?.map((l) => l.lugar)).toEqual(["Cocos (Cocos Ahorro)", "Cocos (caución a 7 días)"]);
    expect(r.en_su_lugar?.[0]?.tope).toContain(pesos(1_000_000, 0));
    expect(r.en_su_lugar?.[1]?.comision).toBeDefined();
  });

  it("si dice que no la invierte, no le vuelve a preguntar", () => {
    const r = calcularMeta({ objetivo: 1_200_000, moneda: "ARS", meses: 2, lugar: "Sin invertir" }, supuestos, hoy);
    if ("error" in r) throw new Error(r.error);
    expect(r.en_su_lugar).toBeUndefined();
    expect(r.falta).toBeUndefined();
  });

  it("en dólares: no se ajusta por inflación ni rinde", () => {
    const r = calcularMeta({ objetivo: 2000, moneda: "USD", meses: 10, ahorrado: 500 }, supuestos, hoy);
    if ("error" in r) throw new Error(r.error);
    expect(r.por_mes_sin_invertir).toBe(dolares(150, 0));
    expect(r.en_su_lugar).toBeUndefined();
    expect(r.falta).toBeUndefined();
    expect(r.cuesta_en_esa_fecha).toBeUndefined();
  });

  it("con una fecha: cuenta los meses completos hasta el principio de ese mes", () => {
    // Del 20/12/2026 al 01/03/2027 hay 2 meses completos.
    const r = calcularMeta({ objetivo: 900_000, moneda: "ARS", fecha: "2027-03" }, { lugares: [], inflacionMensual: null }, hoy);
    if ("error" in r) throw new Error(r.error);
    expect(r.meses).toBe(2);
    expect(r.para).toBe(mesAnio("2027-03-01"));
    expect(r.por_mes_sin_invertir).toBe(pesos(450_000, 0));
  });

  it("si ya alcanza, lo dice; si la fecha es este mes, no calcula", () => {
    const r = calcularMeta({ objetivo: 100_000, moneda: "ARS", meses: 3, ahorrado: 200_000 }, supuestos, hoy);
    if ("error" in r) throw new Error(r.error);
    expect(r.por_mes_sin_invertir).toBe(pesos(0, 0));
    expect(r.ya_alcanza).toBeDefined();
    expect("error" in calcularMeta({ objetivo: 100_000, moneda: "ARS", fecha: "2026-12" }, supuestos, hoy)).toBe(true);
  });

  it("el esquema pide para cuándo y una fecha válida", () => {
    expect(ESQUEMAS.calcular_meta.safeParse({ objetivo: 1000, moneda: "ARS" }).success).toBe(false);
    expect(ESQUEMAS.calcular_meta.safeParse({ objetivo: 1000, moneda: "ARS", fecha: "2027-13" }).success).toBe(false);
    expect(ESQUEMAS.calcular_meta.safeParse({ objetivo: 1000, moneda: "ARS", meses: 0 }).success).toBe(false);
    expect(ESQUEMAS.calcular_meta.safeParse({ objetivo: 1000, moneda: "ARS", meses: 6, ahorrado: null }).success).toBe(true);
  });
});
