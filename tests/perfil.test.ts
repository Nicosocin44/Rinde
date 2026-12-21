import { describe, expect, it } from "vitest";
import { describirEmpresa, menciona, nombreParaBuscar } from "@/lib/activos/perfil";
import { NOMBRES_CEDEARS } from "@data/ar/cedears-nombres";
import { DESCRIPCION_ETF } from "@data/ar/wikipedia";
import { armarNombres, armarPerfil, sparqlSchema } from "@/lib/data/adapters/wikidata";
import { esDescripcion } from "@/lib/data/adapters/wikipedia";
import respuestas from "./fixtures/wikidata.json";

// Respuestas reales de Wikidata (18/11/2026) para NBIS (Nebius Group) y C (que tiene tickers viejos de otras empresas).

describe("perfil de empresa (Wikidata)", () => {
  it("arma el perfil de NBIS con país, sede, fundación, web, industrias y bolsa", () => {
    const p = armarPerfil(sparqlSchema.parse(respuestas.NBIS).results.bindings)!;
    expect(p.nombre).toBe("Nebius Group");
    expect(p.pais).toBe("Países Bajos");
    expect(p.sede).toBe("Ámsterdam");
    expect(p.fundacion).toBe(2004);
    expect(p.web).toBe("https://nebius.group/");
    expect(p.bolsa).toBe("Nasdaq");
    expect(p.industrias).toContain("inteligencia artificial");
    expect(p.empleados?.cantidad).toBeGreaterThan(0);
    expect(p.wikipediaEn).toBe("https://en.wikipedia.org/wiki/Nebius_Group");
  });

  it("con un ticker compartido elige la empresa vigente más conocida (C → Citigroup)", () => {
    expect(armarPerfil(sparqlSchema.parse(respuestas.C).results.bindings)?.nombre).toBe("Citigroup");
  });

  it("sin filas no hay perfil", () => {
    expect(armarPerfil([])).toBeNull();
  });

  it("descripción en castellano con lo que hay", () => {
    const p = armarPerfil(sparqlSchema.parse(respuestas.NBIS).results.bindings)!;
    expect(describirEmpresa({ ...p, industrias: ["inteligencia artificial"] })).toBe(
      "Nebius Group es una empresa de inteligencia artificial con sede en Ámsterdam (Países Bajos), fundada en 2004. Cotiza en Nasdaq.",
    );
    expect(describirEmpresa({ ...p, industrias: [], sede: null, fundacion: null, bolsa: "Bolsa de Buenos Aires" })).toBe(
      "Nebius Group es una empresa con sede en Países Bajos. Cotiza en la Bolsa de Buenos Aires.",
    );
  });
});

describe("la descripción de la ficha", () => {
  it("un resto de la edición de Wikipedia no es una descripción", () => {
    expect(esDescripcion("miniaturadeimagen")).toBe(false);
    expect(esDescripcion(" ")).toBe(false);
    expect(esDescripcion("Tenaris S.A. es una empresa metalúrgica multinacional.")).toBe(true);
  });

  it("cada fondo tiene la suya: no son empresas y no salen de Wikipedia", () => {
    const fondos = Object.entries(NOMBRES_CEDEARS).filter(([, n]) => /^ET[FN] /.test(n));
    expect(fondos.length).toBeGreaterThan(40);
    expect(fondos.filter(([t]) => !DESCRIPCION_ETF[t]).map(([t]) => t)).toEqual([]);
  });
});

describe("noticias de una empresa por su nombre", () => {
  it("saca los sufijos societarios y descarta nombres ambiguos o cortos", () => {
    expect(nombreParaBuscar("Nebius Group")).toBe("Nebius");
    expect(nombreParaBuscar("Palantir Technologies Inc.")).toBe("Palantir");
    expect(nombreParaBuscar("Vale S.A.")).toBeNull();
    expect(nombreParaBuscar("Nu Holdings")).toBeNull();
    expect(nombreParaBuscar("IBM")).toBeNull();
    expect(nombreParaBuscar("Moderna")).toBeNull();
  });

  it("busca la palabra completa, sin importar mayúsculas ni acentos", () => {
    expect(menciona("Nebius se dispara tras su balance", "Nebius")).toBe(true);
    expect(menciona("NEBIUS: récord de ingresos", "Nebius")).toBe(true);
    expect(menciona("La compañía Nebiusx no existe", "Nebius")).toBe(false);
    expect(menciona("Pampa Energía invierte", "Pampa Energia")).toBe(true);
  });
});

describe("nombres en tanda (Wikidata)", () => {
  const fila = (t: string, nombre: string, n: number) => ({ t: { type: "literal", value: t }, empresaLabel: { type: "literal", value: nombre }, n: { type: "literal", value: String(n) } });
  it("un nombre por ticker: el de la empresa más conocida, sin ids sueltos", () => {
    expect(armarNombres([fila("MU", "Micron Technology", 40), fila("C", "Q12306354", 0), fila("C", "Citigroup", 50), fila("C", "Stellantis North America", 30)])).toEqual({
      MU: "Micron Technology",
      C: "Citigroup",
    });
  });
});
