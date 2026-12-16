import { describe, expect, it } from "vitest";
import { decidir, ESPERA_ENTRE_MAILS_MS, firma, type EstadoAviso } from "@/lib/alertas/aviso";
import { evaluar, type Alerta, type FotoMercado, type Resultado } from "@/lib/alertas/evaluar";
import { mailAlertas } from "@/lib/alertas/mail";
import { linksDeBaja } from "@/lib/informe/baja";

const foto: FotoMercado = {
  dolares: { mep: 1672.5, blue: 1705 },
  mejorTasa: { tna: 0.22, nombre: "Brubank" },
  lecapVsPlazoFijo: null,
  mejorCompra: { USD: null, USDT: null },
  vencimientos: [
    { nombre: "LECAP S16L7", fecha: "2026-12-18", dias: 2 },
    { nombre: "Plazo fijo", fecha: "2026-12-30", dias: 14 },
  ],
  asOf: "2026-12-16T14:20:00Z",
};
const mep: Alerta = { id: "a1", tipo: "precio", dolar: "mep", condicion: "mayor", valor: 1650, creada: "2026-12-10T12:00:00Z", activa: true };
const ahora = new Date("2026-12-16T17:20:00Z");
const hace = (horas: number) => new Date(ahora.getTime() - horas * 3_600_000).toISOString();
const cumplida: Resultado = { cumplida: true, actual: "$ 1.672,50", mensaje: "El dólar MEP está en $ 1.672,50." };
const noCumplida: Resultado = { cumplida: false, actual: "$ 1.640", mensaje: "El dólar MEP está en $ 1.640,00." };
const estado = (e: Partial<EstadoAviso>): EstadoAviso => ({ firma: firma(mep), cumplida: null, clave: null, avisada: null, ...e });

describe("evaluar: lo que necesita el aviso por mail", () => {
  it("sin dato lo dice, para no confundirlo con 'dejó de cumplirse'", () => {
    const r = evaluar({ ...mep, dolar: "ccl" }, foto);
    expect(r).toMatchObject({ cumplida: false, actual: "Sin dato", sinDato: true });
    expect(evaluar({ id: "t", tipo: "comparacion", creada: "", activa: true }, foto).sinDato).toBe(true);
  });

  it("un dato que no cumple no es 'sin dato'", () => {
    expect(evaluar({ ...mep, valor: 1700 }, foto)).toMatchObject({ cumplida: false });
    expect(evaluar({ ...mep, valor: 1700 }, foto).sinDato).toBeUndefined();
  });

  it("en los vencimientos, la clave es qué vence", () => {
    const r = evaluar({ id: "v", tipo: "vencimiento", dias: 3, creada: "", activa: true }, foto);
    expect(r).toMatchObject({ cumplida: true, clave: "LECAP S16L7|2026-12-18", mensaje: "LECAP S16L7 vence en 2 días." });
  });
});

describe("cuándo se manda el mail", () => {
  it("la primera vez que se cumple, avisa", () => {
    const d = decidir(mep, cumplida, undefined, ahora);
    expect(d).toMatchObject({ avisar: true, nueva: true, estado: { cumplida: true, clave: "si", avisada: null } });
  });

  it("mientras sigue cumpliéndose, no vuelve a avisar", () => {
    expect(decidir(mep, cumplida, estado({ cumplida: true, clave: "si", avisada: hace(30) }), ahora).avisar).toBe(false);
  });

  it("si deja de cumplirse y vuelve a cumplirse, avisa de nuevo (pasadas 12 horas del último mail)", () => {
    const d1 = decidir(mep, noCumplida, estado({ cumplida: true, clave: "si", avisada: hace(20) }), ahora);
    expect(d1).toMatchObject({ avisar: false, estado: { cumplida: false, clave: null, avisada: hace(20) } });
    expect(decidir(mep, cumplida, d1.estado, ahora).avisar).toBe(true);
  });

  it("si va y viene en menos de 12 horas, no manda un mail por vuelta", () => {
    const d = decidir(mep, cumplida, estado({ cumplida: false, avisada: hace(2) }), ahora);
    expect(d.avisar).toBe(false);
    // Y queda como cumplida: no avisa recién cuando pasen las 12 horas si nunca dejó de cumplirse.
    expect(d.estado.cumplida).toBe(true);
    expect(ESPERA_ENTRE_MAILS_MS).toBe(12 * 3_600_000);
  });

  it("si la fuente no respondió, no cambia nada", () => {
    const antes = estado({ cumplida: true, clave: "si", avisada: hace(30) });
    const d = decidir(mep, { cumplida: false, actual: "Sin dato", mensaje: "", sinDato: true }, antes, ahora);
    expect(d).toMatchObject({ avisar: false, nueva: false, estado: antes });
    // Cuando vuelve el dato y sigue cumpliéndose, no es un aviso nuevo.
    expect(decidir(mep, cumplida, d.estado, ahora).avisar).toBe(false);
  });

  it("si la persona cambia la alerta, empieza de cero (aunque haya un mail reciente)", () => {
    const otra: Alerta = { ...mep, valor: 1660 };
    const d = decidir(otra, cumplida, estado({ cumplida: true, clave: "si", avisada: hace(1) }), ahora);
    expect(d).toMatchObject({ avisar: true, nueva: true, estado: { firma: firma(otra), avisada: null } });
  });

  it("el aviso dentro del sitio (ultimaVez) no cambia la alerta", () => {
    expect(firma({ ...mep, ultimaVez: "2026-12-16T15:00:00Z" })).toBe(firma(mep));
    expect(firma({ ...mep, activa: false })).not.toBe(firma(mep));
  });

  it("vencimientos: avisa por cada cosa que entra en el plazo", () => {
    const v: Alerta = { id: "v", tipo: "vencimiento", dias: 3, creada: "", activa: true };
    const antes: EstadoAviso = { firma: firma(v), cumplida: true, clave: "LECAP S16L7|2026-12-18", avisada: hace(13) };
    const otra: Resultado = { cumplida: true, actual: "", mensaje: "Plazo fijo vence en 3 días.", clave: "Plazo fijo|2026-12-30" };
    expect(decidir(v, otra, antes, ahora).avisar).toBe(true);
    expect(decidir(v, { ...otra, clave: "LECAP S16L7|2026-12-18" }, antes, ahora).avisar).toBe(false);
  });
});

describe("el mail de alertas", () => {
  const baja = "https://www.donderinde.com.ar/mail/baja?t=abc&que=alertas";

  it("una alerta: el asunto es lo que pasó", () => {
    const m = mailAlertas([{ descripcion: "Dólar MEP por encima de $ 1.650", mensaje: "El dólar MEP está en $ 1.672,50." }], baja, ahora);
    expect(m.asunto).toBe("El dólar MEP está en $ 1.672,50");
    expect(m.html).toContain("Tu alerta: Dólar MEP por encima de $ 1.650");
    expect(m.html).toContain("Lo vimos a las 14:20");
    expect(m.html).toContain(`href="${baja.replace(/&/g, "&amp;")}"`);
    expect(m.html).toContain("/alertas");
    expect(m.texto).toContain(`Dejar de recibir alertas por mail: ${baja}`);
    expect(m.html).not.toMatch(/recomendaci[oó]n de inversi[oó]n/i);
  });

  it("varias alertas van en un solo mail", () => {
    const m = mailAlertas(
      [
        { descripcion: "Dólar MEP por encima de $ 1.650", mensaje: "El dólar MEP está en $ 1.672,50." },
        { descripcion: "Alguna billetera o cuenta paga más de 21 % TNA", mensaje: "Brubank paga 22 % TNA." },
      ],
      baja,
      ahora,
    );
    expect(m.asunto).toBe("Se cumplieron 2 de tus alertas");
    expect(m.html).toContain("Brubank paga 22 % TNA.");
  });

  it("escapa lo que viene de la alerta", () => {
    const m = mailAlertas([{ descripcion: "<b>x</b>", mensaje: "<script>y</script>" }], baja, ahora);
    expect(m.html).not.toContain("<script>y");
    expect(m.html).toContain("&lt;script&gt;");
  });

  it("los links de baja apuntan a la página y a la baja de un clic", () => {
    expect(linksDeBaja("https://www.donderinde.com.ar", "abc", "alertas")).toEqual({
      url: "https://www.donderinde.com.ar/mail/baja?t=abc&que=alertas",
      post: "https://www.donderinde.com.ar/api/mail/baja?t=abc&que=alertas",
    });
    expect(linksDeBaja("https://www.donderinde.com.ar", "abc", "informe").url).toBe("https://www.donderinde.com.ar/mail/baja?t=abc");
  });
});
