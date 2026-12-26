import { describe, expect, it } from "vitest";
import type { OpcionPesos } from "@/lib/data/types";
import { billeterasDeApps } from "@/lib/rankings/pesos";
import { etiquetaOpcion, mejoresPorTipo, notaOpcion, opcionesParaElegir } from "@/lib/simulador";

const opcion = (o: Partial<OpcionPesos>): OpcionPesos => ({
  id: "x",
  nombre: "X",
  proveedorId: "x",
  tipo: "billetera",
  tna: 0.2,
  tea: 0.22,
  tem: 0.0167,
  plazoDias: null,
  liquidez: "inmediata",
  tope: null,
  condicionEspecial: false,
  garantia: "Sin garantía",
  riesgo: "bajo",
  asOf: "2026-12-05",
  fuenteId: "argentinadatos",
  ...o,
});

const OPCIONES: OpcionPesos[] = [
  opcion({ id: "pf:nacion-90", nombre: "Banco Nación", tipo: "plazo_fijo", plazoDias: 90, tea: 0.248, detalle: "Plazo fijo a 90 días" }),
  opcion({ id: "pf:galicia-30", nombre: "Galicia", tipo: "plazo_fijo", plazoDias: 30, tea: 0.199, detalle: "Plazo fijo a 30 días" }),
  opcion({ id: "pf:nacion-30", nombre: "Banco Nación", tipo: "plazo_fijo", plazoDias: 30, tea: 0.21, detalle: "Plazo fijo a 30 días" }),
  opcion({ id: "lecap:S16F7", nombre: "LECAP S16F7", tipo: "lecap", plazoDias: 68, tea: 0.298, detalle: "Vence el 16/02/2027" }),
  opcion({ id: "lecap:T15E7", nombre: "BONCAP T15E7", tipo: "lecap", plazoDias: 36, tea: 0.291, detalle: "Vence el 15/01/2027" }),
  opcion({ id: "fci:adcap-a", nombre: "Adcap Ahorro Pesos", tipo: "fci", detalle: "Fondo money market · Clase A" }),
  opcion({ id: "caucion:7", nombre: "Caución a 7 días", tipo: "caucion", plazoDias: 7, detalle: "Colocadora, en un broker" }),
  opcion({ id: "caucion:1", nombre: "Caución a 1 día", tipo: "caucion", plazoDias: 1, detalle: "Colocadora, en un broker" }),
  opcion({ id: "cuenta:brubank", nombre: "Brubank", tipo: "cuenta", detalle: "Cuenta Max hasta $1.000.000", tope: 1_000_000 }),
  opcion({ id: "billetera:belo", nombre: "Belo", tipo: "billetera" }),
  opcion({ id: "cuenta:nacion", nombre: "Banco Nación", tipo: "cuenta", condicionEspecial: true, condicion: "Con haberes acreditados" }),
];

describe("simulador: elegir cualquier opción", () => {
  it("arma los grupos en orden, con todas las opciones (también las que piden condiciones)", () => {
    const grupos = opcionesParaElegir(OPCIONES);
    expect(grupos.map((g) => g.etiqueta)).toEqual(["Billeteras y cuentas", "Fondos de dinero", "Plazo fijo", "Caución", "LECAPs y BONCAPs"]);
    expect(grupos.flatMap((g) => g.opciones).length).toBe(OPCIONES.length);
    expect(grupos[0]!.opciones.map((o) => o.id)).toEqual(["cuenta:nacion", "billetera:belo", "cuenta:brubank"]);
  });

  it("bancos por nombre y después por plazo; caución y letras por plazo", () => {
    const grupos = opcionesParaElegir(OPCIONES);
    expect(grupos.find((g) => g.etiqueta === "Plazo fijo")!.opciones.map((o) => o.id)).toEqual(["pf:nacion-30", "pf:nacion-90", "pf:galicia-30"]);
    expect(grupos.find((g) => g.etiqueta === "Caución")!.opciones.map((o) => o.id)).toEqual(["caucion:1", "caucion:7"]);
    expect(grupos.find((g) => g.etiqueta === "LECAPs y BONCAPs")!.opciones.map((o) => o.id)).toEqual(["lecap:T15E7", "lecap:S16F7"]);
  });

  it("cada opción se lee con lo que la distingue y su TEA", () => {
    expect(etiquetaOpcion(OPCIONES[0]!)).toMatch(/^Banco Nación · 90 días · 24,8\s% TEA$/);
    expect(etiquetaOpcion(OPCIONES[3]!)).toMatch(/^LECAP S16F7 · Vence el 16\/02\/2027 · 29,8\s% TEA$/);
    expect(etiquetaOpcion(OPCIONES[5]!)).toMatch(/^Adcap Ahorro Pesos · Clase A · 22,0\s% TEA$/);
    expect(etiquetaOpcion(OPCIONES[8]!)).toMatch(/^Brubank · Cuenta Max hasta \$1\.000\.000 · 22,0\s% TEA$/);
  });

  it("aclara si el plazo fijo se renueva o dura más que lo simulado", () => {
    expect(notaOpcion(OPCIONES[2]!, 90)).toBe("renovándolo al mismo plazo");
    expect(notaOpcion(OPCIONES[0]!, 90)).toBeUndefined();
    expect(notaOpcion(OPCIONES[0]!, 30)).toBe("dura 90 días: no se puede sacar antes");
  });

  it("aclara cuándo vence la letra y qué pasa antes o después", () => {
    expect(notaOpcion(OPCIONES[3]!, 30)).toBe("vence en 68 días: antes, la vendés a precio de mercado");
    expect(notaOpcion(OPCIONES[3]!, 90)).toBe("vence en 68 días: después, reinvertida a la misma tasa");
    expect(notaOpcion(OPCIONES[3]!, 68)).toBe("vence en 68 días");
  });

  it("avisa si la tasa pide condiciones, y no dice nada de más en una billetera común", () => {
    expect(notaOpcion(OPCIONES[10]!, 30)).toBe("con condiciones: con haberes acreditados");
    expect(notaOpcion(OPCIONES[9]!, 30)).toBeUndefined();
  });
});

describe("billeteras que pagan con un fondo", () => {
  it("Mercado Pago aparece como billetera, con la tasa de su fondo; un fondo sin app o que no está, no", () => {
    const fondo = opcion({ id: "fci:mercado-fondo-a", nombre: "Mercado Fondo", tipo: "fci", tea: 0.209 });
    const apps = billeterasDeApps(
      [
        { id: "fci:mercado-fondo-a", fondo: "Mercado Fondo", accesoPor: "Mercado Pago" },
        { id: "fci:adcap-a", fondo: "Adcap Ahorro Pesos" },
        { id: "fci:no-esta", fondo: "Otro", accesoPor: "Otra app" },
      ],
      [fondo, OPCIONES[5]!],
    );
    expect(apps).toHaveLength(1);
    expect(apps[0]).toMatchObject({ id: "fci:mercado-fondo-a", nombre: "Mercado Pago", tipo: "billetera", tea: 0.209, detalle: "Rinde con el fondo Mercado Fondo" });
  });
});

describe("La mejor de cada tipo (Simulador y portada de Calculadoras)", () => {
  it("el plazo fijo entra solo si termina a tiempo, y la letra es la de vencimiento más parecido", () => {
    const a90 = mejoresPorTipo(OPCIONES, 90);
    expect(a90.find((m) => m.titulo === "Plazo fijo")?.o.id).toBe("pf:nacion-90");
    expect(a90.find((m) => m.titulo === "LECAP")?.o.id).toBe("lecap:S16F7");
    const a30 = mejoresPorTipo(OPCIONES, 30);
    expect(a30.find((m) => m.titulo === "Plazo fijo")?.o.id).toBe("pf:nacion-30");
    expect(a30.find((m) => m.titulo === "LECAP")?.o.id).toBe("lecap:T15E7");
  });

  it("deja afuera las que piden condiciones, y un tipo sin opciones no aparece", () => {
    const r = mejoresPorTipo([opcion({ id: "a", tea: 0.4, condicionEspecial: true }), opcion({ id: "b", tea: 0.2 })], 30);
    expect(r.map((m) => [m.titulo, m.o.id])).toEqual([["Billetera o cuenta", "b"]]);
  });
});
