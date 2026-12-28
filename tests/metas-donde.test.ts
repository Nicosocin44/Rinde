import { describe, expect, it } from "vitest";
import { evaluarMeta, type AporteMeta, type InstrumentoMeta, type Meta } from "@/lib/calculos";
import type { OpcionPesos } from "@/lib/data/types";
import { evaluarConLugar, lugarCorto, lugarDelPlan, lugarExplicado, type LugarConTasa } from "@/lib/metas/donde";
import { SIN_INVERTIR } from "@/lib/metas/instrumentos";
import { buscarLugares, lugaresDeHoy } from "@/lib/metas/lugares-de-hoy";

const llano = (t: string) => t.replace(/[\u00a0\u202f]/g, " ");
const HOY = "2026-12-22";

const opcion = (o: Partial<OpcionPesos> & Pick<OpcionPesos, "id" | "nombre" | "tipo" | "proveedorId" | "tea">): OpcionPesos => ({
  tna: o.tea, tem: 0, plazoDias: null, liquidez: "inmediata", tope: null, condicionEspecial: false, garantia: "Sin garantía", riesgo: "bajo", asOf: HOY, fuenteId: "argentinadatos", ...o,
});

const OPCIONES: OpcionPesos[] = [
  opcion({ id: "fci:vinci", nombre: "Vinci Compass Liquidez", tipo: "fci", proveedorId: "vincicompass", tea: 0.247 }),
  opcion({ id: "fci:mercado-fondo", nombre: "Mercado Fondo (Mercado Pago)", tipo: "fci", proveedorId: "mercadopago", tea: 0.216 }),
  opcion({ id: "fci:cocos-ahorro", nombre: "Cocos Ahorro", tipo: "fci", proveedorId: "cocos", tea: 0.22 }),
  opcion({ id: "cuenta:brubank-max", nombre: "Brubank", detalle: "Cuenta Max hasta $1.000.000", tipo: "cuenta", proveedorId: "brubank", tea: 0.209, tope: 1_000_000 }),
  opcion({ id: "cuenta:brubank-sel", nombre: "Brubank", detalle: "Cuenta Max, solo cartera seleccionada hasta $2.000.000", tipo: "cuenta", proveedorId: "brubank", tea: 0.246, tope: 2_000_000 }),
  opcion({ id: "cuenta:naranja-x", nombre: "Naranja X", tipo: "billetera", proveedorId: "naranjax", tea: 0.221, tope: 1_000_000 }),
  opcion({ id: "cuenta:cresium", nombre: "Cresium", tipo: "billetera", proveedorId: "cresium", tea: 0.233, condicion: "Solo Personas Jurídicas.", condicionEspecial: true }),
  opcion({ id: "cuenta:uala-plus", nombre: "Ualá Plus", tipo: "billetera", proveedorId: "uala", tea: 0.271, condicion: "Sumá $500.000 en ciertas operaciones.", condicionEspecial: true }),
  opcion({ id: "cuenta:uala", nombre: "Ualá", tipo: "billetera", proveedorId: "uala", tea: 0.209, tope: 1_000_000 }),
  opcion({ id: "pf:bapro:30", nombre: "Banco Provincia", tipo: "plazo_fijo", proveedorId: "bapro", tea: 0.23, plazoDias: 30 }),
  opcion({ id: "pf:btf:30", nombre: "Banco Tierra del Fuego", tipo: "plazo_fijo", proveedorId: "btf", tea: 0.23, plazoDias: 30 }),
  opcion({ id: "pf:bna:30", nombre: "Banco Nación", tipo: "plazo_fijo", proveedorId: "bna", tea: 0.2, plazoDias: 30 }),
  opcion({ id: "pf:bna:90", nombre: "Banco Nación", tipo: "plazo_fijo", proveedorId: "bna", tea: 0.21, plazoDias: 90 }),
  opcion({ id: "caucion:7", nombre: "Caución a 7 días", tipo: "caucion", proveedorId: "byma", tna: 0.24, tea: 0.27, plazoDias: 7 }),
  opcion({ id: "lecap:S29E7", nombre: "LECAP S29E7", tipo: "lecap", proveedorId: "tesoro", tea: 0.276, plazoDias: 37 }),
];
const LUGARES = lugaresDeHoy(OPCIONES);
const lugar = (id: string) => LUGARES.find((l) => l.id === id)!;
const nombres = (l: LugarConTasa[]) => l.map((x) => x.nombre);

describe("Metas · los lugares de hoy", () => {
  it("están todos los brokers con tarifario, por nombre y no por tasa", () => {
    expect(nombres(LUGARES.filter((l) => l.grupo === "broker"))).toEqual([
      "Adcap · Caución a 7 días",
      "Allaria · Caución a 7 días",
      "Balanz · Caución a 7 días",
      "Bull Market · Caución a 7 días",
      "Cocos · Caución a 7 días",
      "Cocos · Cocos Ahorro",
      "IOL · Caución a 7 días",
      "PPI · Caución a 7 días",
      "SBS · Caución a 7 días",
    ]);
  });

  it("la caución va neta de lo que cobra cada broker (golden, a mano)", () => {
    // IOL: 24 % − 1,8 % × 1,21 − 0,1825 % × 1,21 = 21,601175 % TNA. A 7 días: (1 + 0,21601175 × 7/365)^(365/7) − 1 = 24,056 %.
    expect(lugar("caucion:7@iol").tea).toBeCloseTo(0.24056, 4);
    expect(lugar("caucion:7@iol").tea).toBeLessThan(0.27);
  });

  it("se busca por la app, los repetidos se distinguen y las cuentas de empresas no van", () => {
    expect(lugar("fci:mercado-fondo")).toMatchObject({ nombre: "Mercado Pago · Mercado Fondo", grupo: "billetera" });
    expect(lugar("cuenta:brubank-max").nombre).toBe("Brubank · Cuenta Max");
    expect(lugar("cuenta:brubank-sel").nombre).toBe("Brubank · Cuenta Max, solo cartera seleccionada");
    expect(lugar("cuenta:cresium")).toBeUndefined();
    expect(lugar("cuenta:uala-plus").condicion).toBe("Sumá $500.000 en ciertas operaciones.");
    expect(lugar("pf:bna:30").nombre).toBe("Banco Nación · Plazo fijo a 30 días");
    expect(lugar("pf:bna:90")).toBeUndefined();
  });
});

describe("Metas · encontrar el lugar que nombra la persona", () => {
  const buscar = (t: string) => nombres(buscarLugares(t, LUGARES));
  it("como lo escriba: con o sin acento, junto, a medias o el nombre entero", () => {
    expect(buscar("mercadopago")).toEqual(["Mercado Pago · Mercado Fondo"]);
    expect(buscar("la tengo en Mercado Pago")).toEqual(["Mercado Pago · Mercado Fondo"]);
    expect(buscar("naranja")).toEqual(["Naranja X"]);
    expect(buscar("UALA")).toEqual(["Ualá · Cuenta remunerada", "Ualá Plus"]);
    expect(buscar("Ualá · Cuenta remunerada")).toEqual(["Ualá · Cuenta remunerada"]);
    expect(buscar("banco provincia")).toEqual(["Banco Provincia · Plazo fijo a 30 días"]);
    expect(buscar("Nación")).toEqual(["Banco Nación · Plazo fijo a 30 días"]);
    expect(buscar("InvertirOnline")).toEqual(["IOL · Caución a 7 días"]);
    expect(buscar("Cocos · Cocos Ahorro")).toEqual(["Cocos · Cocos Ahorro"]);
  });
  it("un broker trae todo lo que tiene; si dice qué, solo eso", () => {
    expect(buscar("Cocos")).toEqual(["Cocos · Caución a 7 días", "Cocos · Cocos Ahorro"]);
    expect(buscar("caución en Cocos")).toEqual(["Cocos · Caución a 7 días"]);
  });
  it("si no lo conoce, no inventa", () => {
    for (const t of ["Personal Pay", "banco", "un broker", "la caución", ""]) expect(buscar(t)).toEqual([]);
  });
});

describe("Metas · de dónde sale la tasa", () => {
  const aporte = (fecha: string, instrumento: InstrumentoMeta, monto = 100_000): AporteMeta => ({ id: `${fecha}-${instrumento.id}`, fecha, monto, instrumento });
  const meta = (m: Partial<Meta> = {}): Meta => ({ id: "m", nombre: "Viaje", moneda: "ARS", objetivo: 1_200_000, fechaObjetivo: "2027-10-22", aporteMensual: 100_000, teaManual: null, creada: HOY, aportes: [], ajustes: [], ...m });
  const contexto = { teaReferencia: 0.247, inflacionMensual: 0.017 };

  it("sin decir dónde, no supone la mejor opción del día: no suma rendimiento", () => {
    const { estado, lugar: l } = evaluarConLugar(meta(), LUGARES, contexto, HOY);
    expect(l).toBeNull();
    expect(estado.teaPlan).toBe(0);
    expect(estado.aporteNecesario).toBe(evaluarMeta(meta({ teaManual: 0 }), contexto, HOY).aporteNecesario);
    expect(lugarCorto(l)).toBe("Sin sumar rendimiento");
    expect(lugarExplicado(l, 0)).toContain("todavía no dijiste dónde");
  });

  it("con un lugar elegido usa su tasa de hoy, no la del día en que lo eligió", () => {
    const m = meta({ lugar: { ...lugar("fci:mercado-fondo"), tea: 0.4 } });
    const { estado, lugar: l } = evaluarConLugar(m, LUGARES, contexto, HOY);
    expect(estado.teaPlan).toBe(0.216);
    expect(llano(lugarCorto(l))).toBe("En Mercado Pago, al 21,6 %");
    expect(llano(lugarExplicado(l, 1_200_000))).toBe("en Mercado Pago (Mercado Fondo), que hoy rinde 21,6 % al año.");
  });

  it("si hoy no está su tasa, va la última que vimos y lo dice", () => {
    const l = lugarDelPlan(meta({ lugar: { id: "cuenta:x", nombre: "Billetera X", tipo: "billetera", tea: 0.3 } }), LUGARES);
    expect(l).toMatchObject({ tea: 0.3, vieja: true });
    expect(llano(lugarExplicado(l, 0))).toBe("en Billetera X. La última tasa que vimos ahí es 30,0 % al año.");
  });

  it("si no eligió, vale donde puso plata la última vez (los retiros no cuentan)", () => {
    const m = meta({ aportes: [aporte("2026-12-01", lugar("cuenta:naranja-x")), aporte("2026-12-10", lugar("fci:mercado-fondo")), aporte("2026-12-20", lugar("cuenta:naranja-x"), -50_000)] });
    expect(lugarDelPlan(m, LUGARES)).toMatchObject({ nombre: "Mercado Pago · Mercado Fondo", origen: "ultimo", tea: 0.216 });
    const quieta = evaluarConLugar(meta({ aportes: [aporte(HOY, SIN_INVERTIR)] }), LUGARES, contexto, HOY);
    expect(quieta.estado.teaPlan).toBe(0);
    expect(lugarExplicado(quieta.lugar, 0)).toBe("sin invertirla, como la última vez.");
  });

  it("las metas viejas con una tasa escrita a mano la siguen usando", () => {
    const { estado, lugar: l } = evaluarConLugar(meta({ teaManual: 0.2 }), LUGARES, contexto, HOY);
    expect(estado.teaPlan).toBe(0.2);
    expect(llano(lugarExplicado(l, 0))).toBe("a la tasa que escribiste, 20,0 % al año.");
  });

  it("avisa el tope si la meta lo pasa, y que la caución ya está sin comisión", () => {
    const naranja = lugarDelPlan(meta({ lugar: lugar("cuenta:naranja-x") }), LUGARES);
    expect(llano(lugarExplicado(naranja, 1_500_000))).toContain("Paga eso hasta $ 1.000.000");
    expect(lugarExplicado(naranja, 900_000)).not.toContain("hasta");
    expect(lugarExplicado(lugarDelPlan(meta({ lugar: lugar("caucion:7@iol") }), LUGARES), 0)).toMatch(/^en IOL \(caución a 7 días\).*ya sin la comisión\.$/);
  });

  it("la comparación con lo mejor de hoy sigue saliendo de la plata ya puesta, elija el lugar que elija", () => {
    const m = meta({ lugar: lugar("cuenta:naranja-x"), aportes: [aporte("2026-12-01", SIN_INVERTIR)] });
    expect(evaluarConLugar(m, LUGARES, contexto, HOY).estado.comparacion?.teaReferencia).toBe(0.247);
  });
});
