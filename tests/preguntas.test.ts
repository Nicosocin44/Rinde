import { describe, expect, it } from "vitest";
import type { Cripto, Lecap, OpcionPesos, PlazoFijoBanco } from "@/lib/data/types";
import { enumerar } from "@/lib/format";
import { preguntasCripto } from "@/lib/preguntas/cripto";
import { preguntasBilleteras, preguntasCalculadoraPlazoFijo, preguntasLecaps, preguntasPlazoFijo } from "@/lib/preguntas/pesos";

const limpio = (t: string) => t.replace(/\s/g, " ");
const respuesta = (p: { pregunta: string; respuesta: string }[], patron: RegExp) => limpio(p.find((x) => patron.test(x.pregunta))?.respuesta ?? "");

const banco = (nombre: string, porPlazo: PlazoFijoBanco["porPlazo"], tnaNoClientes: number | null = null): PlazoFijoBanco => ({
  id: nombre, banco: nombre, proveedorId: nombre, tnaClientes: porPlazo[30] ?? null, tnaNoClientes, porPlazo, enlace: null,
});

describe("Preguntas del plazo fijo", () => {
  const bancos = [banco("Banco A", { 30: 0.24, 90: 0.25, 180: 0.26, 365: 0.3 }, 0.24), banco("Banco B", { 30: 0.23, 90: 0.22 }), banco("Banco C", { 30: 0.16 })];
  const p = preguntasPlazoFijo(bancos);

  it("dicen quién paga más, cuánto da $ 1.000.000 y la mejor tasa de cada plazo", () => {
    expect(respuesta(p, /Qué banco/)).toBe("A 30 días, Banco A: 24,00 % TNA. Le sigue Banco B, con 23,00 %.");
    // 1.000.000 × 0,16 × 30/365 = 13.150,68 y 1.000.000 × 0,24 × 30/365 = 19.726,03.
    expect(respuesta(p, /Cuánto da/)).toContain("Entre $ 13.151 y $ 19.726 de intereses");
    expect(respuesta(p, /más tiempo/)).toContain("24,00 % a 30 días, 25,00 % a 90 días, 26,00 % a 180 días y 30,00 % a 365 días");
    expect(respuesta(p, /cliente/)).toContain("1 de los 3 bancos");
  });

  it("si dos bancos empatan, nombra a los dos; y avisa cuando la mejor es solo para clientes", () => {
    expect(respuesta(preguntasPlazoFijo([...bancos, banco("Banco D", { 30: 0.24 })]), /Qué banco/)).toBe("A 30 días, Banco A y Banco D: 24,00 % TNA.");
    expect(respuesta(preguntasPlazoFijo([banco("X", { 30: 0.3 }), ...bancos]), /Qué banco/)).toContain("X: 30,00 % TNA, solo para clientes");
  });

  it("sin tasas quedan las preguntas que no dependen de ellas", () => {
    expect(preguntasPlazoFijo([]).map((x) => x.pregunta)).toEqual(["¿Puedo sacar la plata antes?", "¿Está garantizado?"]);
  });

  it("la calculadora muestra la cuenta escrita con la tasa de hoy", () => {
    // 100.000 × 0,24 × 30/365 = 1.972,60.
    expect(respuesta(preguntasCalculadoraPlazoFijo(0.24, "Banco A"), /se calculan/)).toContain("100.000 × 0,2400 × 30 ÷ 365 = $ 1.972,60");
    expect(respuesta(preguntasCalculadoraPlazoFijo(0.24, "Banco A"), /TNA y TEA/)).toContain("24,00 % TNA a 30 días son 26,83 % TEA");
  });
});

describe("Preguntas de las LECAPs", () => {
  const letra = (ticker: string, dias: number, directo: number, tea: number, enCurva = true) => ({ ticker, dias, directo, tea, enCurva }) as Lecap;
  it("comparan la letra más cercana a 30 días con el mejor plazo fijo, en TEA", () => {
    const p = preguntasLecaps([letra("S99", 5, 0.5, 9, false), letra("S31", 200, 0.18, 0.35), letra("S15", 28, 0.018, 0.262)], [banco("A", { 30: 0.24 })]);
    expect(respuesta(p, /Cuánto gano/)).toContain("con la S15 cobrás $ 1.018.000 en 28 días; con la S31 cobrás $ 1.180.000 en 200 días");
    expect(respuesta(p, /Rinde más/)).toContain("Hoy la S15, que vence en 28 días, rinde 26,2 % TEA, y el mejor plazo fijo a 30 días, 26,8 %");
  });
});

describe("Preguntas de las billeteras", () => {
  const o = (nombre: string, proveedorId: string, tna: number, tope: number | null, liquidez: OpcionPesos["liquidez"] = "inmediata") => ({ nombre, proveedorId, tna, tea: tna, tope, liquidez }) as OpcionPesos;
  const p = preguntasBilleteras([o("Fiwind", "fiwind", 0.3, 500_000), o("Frascos", "naranjax", 0.29, null, "al_vencimiento"), o("Ualá", "uala", 0.21, 1_000_000), o("Mercado Pago", "mercadopago", 0.2, null)]);

  it("nombran a las más buscadas en orden alfabético, solo con la plata a la vista", () => {
    expect(respuesta(p, /Cuánto pagan/)).toMatch(/^Mercado Pago, 20,0 % sin tope; Ualá, 21,0 % hasta \$ 1 M\. /);
  });

  it("muestran cuánto baja la tasa de verdad si la plata pasa el tope", () => {
    // 500.000 de 2.000.000 rinden 30 %: en promedio, 7,5 %.
    expect(respuesta(p, /más plata que el tope/)).toContain("en promedio te queda 7,5 %");
  });
});

describe("Preguntas de cripto", () => {
  const ex = (nombre: string, compras: number) => ({ id: nombre, nombre, compras, vendes: compras, spread: 0, asOf: "" });
  it("bitcoin: el precio en las dos monedas y cuánto compran $ 100.000 en el más barato", () => {
    const btc: Cripto = { simbolo: "BTC", nombre: "Bitcoin", precioArs: 102_000_000, precioUsd: null, exchanges: [ex("Caro", 110_000_000), ex("Barato", 100_000_000)] };
    const p = preguntasCripto({ cripto: btc, precioUsd: 60_000, mep: 1600 });
    expect(respuesta(p, /Cuánto vale/)).toMatch(/^US\$ 60.000 en el mercado internacional y \$ 102.000.000 acá/);
    expect(respuesta(p, /menos de un/)).toContain("0,001000 BTC en Barato");
    expect(respuesta(p, /todos lados/)).toContain("hay 10,0 % de diferencia");
  });

  it("USDT: contra el MEP, con el signo bien puesto", () => {
    const usdt: Cripto = { simbolo: "USDT", nombre: "USDT", precioArs: 1500, precioUsd: 1, exchanges: [ex("A", 1500)] };
    expect(respuesta(preguntasCripto({ cripto: usdt, precioUsd: 1, mep: 1600 }), /MEP/)).toContain("Hoy sale 6,3 % más barato");
    expect(preguntasCripto({ cripto: usdt, precioUsd: 1, mep: null }).some((x) => /MEP/.test(x.pregunta))).toBe(false);
  });
});

describe("enumerar", () => {
  it("cambia la y por e delante de i", () => {
    expect(enumerar(["BCRA", "INDEC"])).toBe("BCRA e INDEC");
    expect(enumerar(["CNV", "BCRA", "Yahoo Finance"])).toBe("CNV, BCRA y Yahoo Finance");
    expect(enumerar(["Uno"])).toBe("Uno");
    expect(enumerar([])).toBe("");
  });
});
