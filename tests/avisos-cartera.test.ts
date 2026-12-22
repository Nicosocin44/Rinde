import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accionables, elegirAvisos } from "@/lib/avisos/elegir";
import { asuntoAvisos, mailAvisos } from "@/lib/avisos/mail";
import { linksDeBaja, tipoDeMail } from "@/lib/informe/baja";
import type { Idea } from "@/lib/insights/reglas";

const ahora = new Date("2026-12-21T13:00:00Z");
const hace = (dias: number) => new Date(ahora.getTime() - dias * 86_400_000).toISOString();
const idea = (regla: Idea["regla"], id: string = regla): Idea => ({ id, regla, titulo: `Título ${id} $ 500.000`, cuenta: `Cuenta <${id}>`, enlace: { etiqueta: "Ver", href: "/pesos/billeteras" } });
const ids = (x: Idea[]) => x.map((i) => i.id);

describe("qué avisos de la cartera van por mail", () => {
  const todasLasReglas = (["vencimiento", "vencido", "liquidez", "sin_reinvertir", "perdida_real", "curva", "moneda", "concentracion"] as const).map((r) => idea(r));

  it("solo las que tienen algo para hacer, y como mucho tres", () => {
    expect(ids(accionables(todasLasReglas))).toEqual(["vencimiento", "vencido", "liquidez", "sin_reinvertir"]);
    expect(ids(elegirAvisos(todasLasReglas, new Map(), ahora))).toEqual(["vencimiento", "vencido", "liquidez"]);
  });

  it("un mail por semana, salvo por un vencimiento", () => {
    const enviados = new Map([["liquidez-a", hace(3)]]);
    expect(elegirAvisos([idea("liquidez", "liquidez-b")], enviados, ahora)).toEqual([]);
    expect(ids(elegirAvisos([idea("vencimiento"), idea("liquidez", "liquidez-b")], enviados, ahora))).toEqual(["vencimiento"]);
    expect(ids(elegirAvisos([idea("liquidez", "liquidez-b")], new Map([["liquidez-a", hace(7)]]), ahora))).toEqual(["liquidez-b"]);
  });

  it("lo mismo no se repite antes de 30 días; un vencimiento, nunca", () => {
    expect(elegirAvisos([idea("liquidez")], new Map([["liquidez", hace(29)]]), ahora)).toEqual([]);
    expect(ids(elegirAvisos([idea("liquidez")], new Map([["liquidez", hace(30)]]), ahora))).toEqual(["liquidez"]);
    expect(elegirAvisos([idea("vencimiento"), idea("vencido")], new Map([["vencimiento", hace(90)], ["vencido", hace(90)]]), ahora)).toEqual([]);
  });

  it("con la alerta de vencimientos por mail, ese aviso no se duplica", () => {
    expect(ids(elegirAvisos([idea("vencimiento"), idea("liquidez")], new Map(), ahora, { alertaDeVencimiento: true }))).toEqual(["liquidez"]);
  });
});

describe("el mail", () => {
  const baja = linksDeBaja("https://www.donderinde.com.ar", "abc", "cartera");

  it("lleva la cuenta, el link de baja propio y los textos escapados", () => {
    const m = mailAvisos([idea("liquidez")], baja.url);
    expect(m.html).toContain("Cuenta &lt;liquidez&gt;");
    expect(m.html).toContain("/pesos/billeteras");
    expect(m.html).toContain("t=abc&amp;que=cartera");
    expect(m.texto).toContain("Dejar de recibir avisos de mi cartera: https://www.donderinde.com.ar/mail/baja?t=abc&que=cartera");
  });

  it("el asunto no muestra montos (se lee en la pantalla bloqueada)", () => {
    for (const r of ["vencido", "liquidez", "sin_reinvertir"] as const) expect(asuntoAvisos([idea(r)])).not.toMatch(/\d/);
    const vence: Idea = { ...idea("vencimiento"), titulo: "Tu plazo fijo vence el jueves" };
    expect(asuntoAvisos([vence])).toBe("Tu plazo fijo vence el jueves");
    expect(asuntoAvisos([vence, idea("liquidez")])).toBe("Tu plazo fijo vence el jueves y otro aviso");
    expect(asuntoAvisos([vence, idea("liquidez"), idea("vencido")])).toBe("Tu plazo fijo vence el jueves y 2 avisos más");
  });

  it("cada link de baja apaga lo suyo; uno viejo, sin tipo, apaga el informe", () => {
    expect(baja.post).toContain("que=cartera");
    expect(tipoDeMail("cartera")).toBe("cartera");
    expect(tipoDeMail("alertas")).toBe("alertas");
    expect(tipoDeMail(null)).toBe("informe");
    expect(tipoDeMail("token")).toBe("informe");
  });
});

it("la tarea de Vercel apunta a la ruta y sale de lunes a viernes a las 10", () => {
  const { schedules } = JSON.parse(readFileSync("vercel.json", "utf8")) as { schedules: Record<string, { schedule: string; path: string; timezone: string }> };
  expect(schedules["cartera-avisos"]).toMatchObject({ schedule: "0 10 * * 1-5", timezone: "America/Argentina/Buenos_Aires", path: "/api/cartera/avisos" });
});
