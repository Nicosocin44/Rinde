import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { describe, expect, it } from "vitest";
import { interpretarArchivos } from "@/lib/cartera/brokers";
import { ajustarFotos, filasDeLectura, instrucciones, LecturaFoto, type MovimientoLeido } from "@/lib/cartera/fotos/lectura";
import { esImagen } from "@/lib/cartera/fotos/servidor";
import { COLUMNAS } from "@/lib/cartera/importar";

const mov = (m: Partial<MovimientoLeido>): MovimientoLeido => ({
  fecha: "2026-12-15",
  tipo_movimiento: "compra",
  activo: "",
  ticker: "",
  tipo_activo: "cedear",
  moneda: "ARS",
  cantidad: "",
  precio: "",
  monto_total: "",
  comision: "",
  duda: "",
  ...m,
});

const HOY = "2026-12-21";
let id = 0;
const nuevoId = () => `m${++id}`;
const vacia = { activos: [], movimientos: [] };

describe("fotos: de lo que lee la IA a filas de la planilla", () => {
  it("arma las filas con los títulos de la planilla y los números con coma decimal", () => {
    const { filas, dudas } = filasDeLectura([mov({ activo: "Apple", ticker: "aapl", cantidad: "10", precio: "18500.5", comision: "150" })]);
    expect(filas[0]).toEqual(COLUMNAS);
    expect(filas[1]).toEqual(["2026-12-15", "compra", "Apple", "AAPL", "cedear", "ARS", "10", "18500,5", "150", "", "", ""]);
    expect(dudas).toEqual([""]);
  });

  it("si solo se ve el total, calcula el precio (por cada 100 nominales en bonos) y lo marca para revisar", () => {
    const { filas, dudas } = filasDeLectura([
      mov({ ticker: "AAPL", cantidad: "4", monto_total: "74000" }),
      mov({ ticker: "AL30", tipo_activo: "bono", moneda: "USD", cantidad: "1000", monto_total: "625" }),
    ]);
    expect(filas[1]![7]).toBe("18500");
    expect(filas[2]![7]).toBe("62,5");
    expect(dudas[0]).toBe("Calculamos el precio con el total y la cantidad.");
  });

  it("en billeteras, dólares y cobros la cantidad es el monto y el precio va vacío", () => {
    const { filas } = filasDeLectura([
      mov({ tipo_movimiento: "deposito", tipo_activo: "billetera", activo: "Mercado Pago", monto_total: "500000" }),
      mov({ tipo_movimiento: "dividendo", ticker: "KO", cantidad: "1200.75", precio: "1" }),
    ]);
    expect(filas[1]!.slice(6, 8)).toEqual(["500000", ""]);
    expect(filas[2]!.slice(6, 8)).toEqual(["1200,75", ""]);
  });

  it("lo que no es un número limpio pasa igual: el lector de la planilla lo marca", () => {
    const { filas } = filasDeLectura([mov({ ticker: "AAPL", cantidad: "diez", precio: "" })]);
    expect(filas[1]![6]).toBe("diez");
  });

  it("toma hasta 50 movimientos por foto", () => {
    expect(filasDeLectura(Array.from({ length: 60 }, () => mov({ ticker: "AAPL", cantidad: "1", precio: "1" }))).filas).toHaveLength(51);
  });
});

describe("fotos: en la vista previa", () => {
  it("pasan por el mismo lector: listas, con error y para revisar, numeradas desde 1 en cada foto", () => {
    const a = filasDeLectura([
      mov({ activo: "Apple", ticker: "AAPL", cantidad: "10", precio: "18500" }),
      mov({ fecha: "", ticker: "GGAL", tipo_activo: "accion", cantidad: "5", precio: "6000" }),
      mov({ ticker: "MSFT", cantidad: "2", precio: "21000", duda: "El precio se lee a medias." }),
    ]);
    const b = filasDeLectura([mov({ tipo_movimiento: "deposito", tipo_activo: "billetera", activo: "Mercado Pago", cantidad: "250000" })]);
    const r = interpretarArchivos(
      [
        { nombre: "Foto 1", filas: a.filas },
        { nombre: "Foto 2", filas: b.filas },
      ],
      vacia,
      HOY,
      nuevoId,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const ajustado = ajustarFotos(
      r,
      new Map([
        ["Foto 1", a.dudas],
        ["Foto 2", b.dudas],
      ]),
    );
    const resumen = ajustado.filas.map((f) => [f.archivo, f.n, f.estado]);
    expect(resumen).toEqual([
      ["Foto 1", 1, "lista"],
      ["Foto 1", 2, "error"],
      ["Foto 1", 3, "aviso"],
      ["Foto 2", 1, "aviso"],
    ]);
    expect(ajustado.filas[1]!.motivos).toContain("Falta la fecha.");
    expect(ajustado.filas[2]!.motivos).toEqual(["Revisalo: El precio se lee a medias."]);
    expect(ajustado.filas[3]!.motivos).toEqual(["Sin TNA: no le sumamos intereses."]);
  });
});

describe("fotos: el pedido a la IA", () => {
  it("las instrucciones llevan la fecha de hoy", () => {
    expect(instrucciones(HOY)).toContain("Hoy es 2026-12-21.");
  });

  it("la forma de la respuesta se puede mandar como salida estructurada y lee una respuesta de ejemplo", () => {
    const formato = zodOutputFormat(LecturaFoto);
    expect(formato.type).toBe("json_schema");
    const ejemplo = { motivo: "", movimientos: [mov({ ticker: "AAPL", cantidad: "1", precio: "18500" })] };
    expect(formato.parse(JSON.stringify(ejemplo))).toEqual(ejemplo);
    expect(LecturaFoto.safeParse({ motivo: "", movimientos: [{ ...ejemplo.movimientos[0], tipo_activo: "acciones" }] }).success).toBe(false);
  });

  it("solo acepta imágenes que son lo que dicen ser", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]).toString("base64");
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]).toString("base64");
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBPVP8 ", "latin1").toString("base64");
    expect(esImagen(jpeg, "image/jpeg")).toBe(true);
    expect(esImagen(png, "image/png")).toBe(true);
    expect(esImagen(webp, "image/webp")).toBe(true);
    expect(esImagen(png, "image/jpeg")).toBe(false);
    expect(esImagen("no es base64!!", "image/png")).toBe(false);
  });
});
