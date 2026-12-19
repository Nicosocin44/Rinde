import { describe, expect, it } from "vitest";
import { armarMailContacto, consultaSchema, Limitador, mensajeDeError, MOTIVOS } from "@/lib/contacto/reglas";

const BASE = { motivo: "consulta", nombre: "Ana Pérez", email: "ana@mail.com", mensaje: "¿Cada cuánto se actualiza el MEP?" };

function error(datos: Record<string, unknown>): string {
  const r = consultaSchema.safeParse(datos);
  if (r.success) throw new Error("Tendría que fallar");
  return mensajeDeError(r.error);
}

describe("consulta de contacto", () => {
  it("acepta una consulta común y limpia lo que no sirve", () => {
    const r = consultaSchema.parse({ ...BASE, nombre: "  Ana\n\tPérez  ", email: " ana@mail.com ", mensaje: "Hola.\r\nSegundo renglón\u0007.", pagina: "/pesos/plazo-fijo" });
    // El nombre va en el asunto: en una sola línea.
    expect(r.nombre).toBe("Ana Pérez");
    expect(r.email).toBe("ana@mail.com");
    // El mensaje conserva los renglones, sin caracteres de control.
    expect(r.mensaje).toBe("Hola.\nSegundo renglón.");
    expect(r.pagina).toBe("/pesos/plazo-fijo");
  });

  it("explica el primer problema con palabras", () => {
    expect(error({ ...BASE, nombre: "   " })).toBe("Escribí tu nombre.");
    expect(error({ ...BASE, email: "ana@" })).toBe("Revisá el mail: parece que tiene un error.");
    expect(error({ ...BASE, mensaje: "hola" })).toBe("Contanos un poco más: al menos 10 caracteres.");
    expect(error({ ...BASE, mensaje: "x".repeat(3001) })).toBe("La consulta es muy larga: hasta 3.000 caracteres.");
    expect(error({ ...BASE, motivo: "spam" })).toBe("Elegí un motivo.");
  });

  it("una página rara se ignora, no frena el envío", () => {
    expect(consultaSchema.parse({ ...BASE, pagina: "https://otro.com" }).pagina).toBeUndefined();
    expect(consultaSchema.parse({ ...BASE, pagina: "/dolar?x=1" }).pagina).toBeUndefined();
  });

  it("cada motivo tiene su texto de ayuda", () => {
    for (const m of MOTIVOS) expect(m.ayuda.length).toBeGreaterThan(0);
  });
});

describe("mail de contacto", () => {
  it("lleva el motivo y el nombre en el asunto, y el mail de quien escribe para responderle", () => {
    const c = consultaSchema.parse({ ...BASE, motivo: "error", pagina: "/dolar" });
    const m = armarMailContacto(c);
    expect(m.asunto).toBe("Contacto · Un dato está mal · Ana Pérez");
    expect(m.texto).toContain("De: Ana Pérez <ana@mail.com>");
    expect(m.texto).toContain("Escribió desde: /dolar");
    expect(m.texto).toContain("¿Cada cuánto se actualiza el MEP?");
  });

  it("escapa el HTML: lo que escribe la persona no puede armar el mail", () => {
    const c = consultaSchema.parse({ ...BASE, nombre: "<b>Ana</b>", mensaje: '<img src=x onerror="alert(1)"> & más' });
    const { html } = armarMailContacto(c);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>Ana");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; más");
  });
});

describe("límite de envíos", () => {
  it("deja 5 por hora por conexión y después vuelve a dejar", () => {
    const l = new Limitador(5, 60 * 60_000);
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(l.permitir("1.2.3.4", t + i)).toBe(true);
    expect(l.permitir("1.2.3.4", t + 10)).toBe(false);
    expect(l.permitir("5.6.7.8", t + 10)).toBe(true);
    expect(l.permitir("1.2.3.4", t + 60 * 60_000 + 1)).toBe(true);
  });

  it("no guarda más claves que el tope", () => {
    const l = new Limitador(1, 1000, 3);
    for (const ip of ["a", "b", "c", "d"]) l.permitir(ip, 0);
    // "a" se olvidó: puede volver a mandar.
    expect(l.permitir("a", 1)).toBe(true);
    expect(l.permitir("d", 1)).toBe(false);
  });
});
