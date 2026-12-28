import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dolares, pesos } from "@/lib/format";
import { faltaLaTasa, lugarInicialDe, metaDesde, paraGuardar, type MetaContada } from "@/lib/metas/contada";
import { aInstrumento, evaluarConLugar, type LugarConTasa } from "@/lib/metas/donde";
import { DOLARES_GUARDADOS, SIN_INVERTIR } from "@/lib/metas/instrumentos";
import { responder } from "@/lib/rindecito/charla";
import { contarMeta, preguntar, type TurnoCharla } from "@/lib/rindecito/cliente";
import { ESQUEMAS, calcularMeta, metaContada } from "@/lib/rindecito/herramientas";
import { EN_METAS, RINDECITO } from "@/lib/rindecito/reglas";

// Nada de esto sale a la red: el modelo, la foto del día y la sesión son de mentira.
const ia = vi.hoisted(() => ({ pedidos: [] as { system: { text: string; cache_control?: unknown }[] }[], respuestas: [] as unknown[] }));
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {}
  return {
    default: class {
      static APIError = APIError;
      messages = {
        stream: (p: never) => {
          ia.pedidos.push(p);
          const mensaje = ia.respuestas.shift() as { content: { type: string; text?: string }[] };
          return {
            on: (_: string, f: (t: string) => void) => mensaje.content.forEach((b) => b.type === "text" && f(b.text!)),
            finalMessage: async () => mensaje,
          };
        },
      };
    },
  };
});
vi.mock("@/lib/rindecito/servidor", () => ({
  fotoDelDia: async () => "Foto del día",
  ejecutar: async (_: string, e: never) => {
    const cuenta = calcularMeta(e, { inflacionMensual: 0.02, lugares: LUGARES }, HOY);
    return { texto: JSON.stringify(cuenta), error: false, meta: "error" in cuenta ? undefined : metaContada(e, LUGARES, HOY) };
  },
}));
vi.mock("@/lib/cuenta/cliente", () => ({ supabase: () => sesion.actual }));

const sesion: { actual: unknown } = { actual: null };
const conSesion = { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } };

const HOY = "2026-12-20";
const comun = { tipo: "fci", plazoDias: null, condicion: null, tope: null } as const;
const LUGARES: LugarConTasa[] = [
  { ...comun, id: "fci:mercado-fondo", nombre: "Mercado Pago · Mercado Fondo", tea: 0.3, grupo: "billetera", proveedorId: "mercadopago" },
  { ...comun, id: "fci:cocos-ahorro", nombre: "Cocos · Cocos Ahorro", tea: 0.25, grupo: "broker", proveedorId: "cocos" },
  { ...comun, id: "caucion:7@cocos", nombre: "Cocos · Caución a 7 días", tea: 0.24, tipo: "caucion", plazoDias: 7, grupo: "broker", proveedorId: "cocos" },
];
const MERCADO = aInstrumento(LUGARES[0]!);
const contexto = { teaReferencia: 0.5, inflacionMensual: 0.02 };
const entrada = (e: Partial<Parameters<typeof metaContada>[0]> = {}) => ESQUEMAS.calcular_meta.parse({ nombre: "viaje a Bariloche", objetivo: 1_200_000, moneda: "ARS", meses: 2, ahorrado: 300_000, ...e });
const contada = (e: Partial<Parameters<typeof metaContada>[0]> = {}) => metaContada(entrada(e), LUGARES, HOY);
const porMes = (c: MetaContada, elegido: Parameters<typeof lugarInicialDe>[1] = null) => evaluarConLugar(metaDesde(c, lugarInicialDe(c, elegido), HOY), LUGARES, contexto, HOY).estado.aporteNecesario;

describe("Metas · la meta que entendió Rindecito", () => {
  it("pasa el texto a datos: nombre, cuánto, para cuándo, lo juntado y dónde", () => {
    expect(contada({ lugar: "mercadopago" })).toEqual({ nombre: "Viaje a Bariloche", moneda: "ARS", objetivo: 1_200_000, fechaObjetivo: "2027-02-20", ahorrado: 300_000, lugares: [MERCADO] });
    expect(contada({ nombre: null, meses: null, fecha: "2027-08", ahorrado: null })).toMatchObject({ nombre: "Mi meta", fechaObjetivo: "2027-08-01", ahorrado: 0, lugares: [] });
  });

  it("la página da lo mismo que la cuenta de Rindecito (golden, a mano)", () => {
    // Las cuentas están explicadas en rindecito.test.ts: 474.240 sin invertir y 462.424,55 en un lugar al 30 % TEA.
    expect(porMes(contada())).toBeCloseTo(474_240, 0);
    expect(porMes(contada({ lugar: "Mercado Pago" }))).toBeCloseTo(462_424.55, 0);
    for (const lugar of ["Mercado Pago", null]) {
      const r = calcularMeta(entrada({ lugar }), { inflacionMensual: 0.02, lugares: LUGARES }, HOY);
      if ("error" in r) throw new Error(r.error);
      expect(pesos(porMes(contada({ lugar })), 0)).toBe(r.en_su_lugar?.[0]?.por_mes ?? r.por_mes_sin_invertir);
    }
  });

  it("en dólares, el viaje a Brasil: (800 − 200) / 8 = 75 por mes", () => {
    const c = contada({ nombre: "Viaje a Brasil", moneda: "USD", objetivo: 800, meses: 8, ahorrado: 200 });
    expect(dolares(porMes(c, MERCADO), 0)).toBe(dolares(75, 0));
    // El lugar recordado es para pesos: en dólares no se usa.
    expect(lugarInicialDe(c, MERCADO)).toBeNull();
    expect(metaDesde(c, null, HOY).aportes[0]?.instrumento).toEqual(DOLARES_GUARDADOS);
  });

  it("manda el lugar que nombró; si no nombró ninguno, el que ya había elegido", () => {
    expect(lugarInicialDe(contada({ lugar: "Mercado Pago" }), aInstrumento(LUGARES[1]!))).toEqual(MERCADO);
    expect(lugarInicialDe(contada(), MERCADO)).toEqual(MERCADO);
    expect(lugarInicialDe(contada({ lugar: "sin invertir" }), MERCADO)).toEqual(SIN_INVERTIR);
  });

  it("nunca supone: sin lugar no suma rendimiento, y con varias opciones elige la persona", () => {
    expect(lugarInicialDe(contada(), null)).toBeNull();
    const cocos = contada({ lugar: "Cocos" });
    expect(cocos.lugares.map((l) => l.id)).toEqual(["fci:cocos-ahorro", "caucion:7@cocos"]);
    expect(lugarInicialDe(cocos, MERCADO)).toBeNull();
    expect(lugarInicialDe(cocos, aInstrumento(LUGARES[2]!))?.id).toBe("caucion:7@cocos");
    expect(porMes(cocos)).toBeCloseTo(474_240, 0);
  });

  it("si no tenemos la tasa de su lugar, queda pendiente y no se guarda como si rindiera 0; con la que da, calcula", () => {
    const sin = contada({ lugar: "Personal Pay" });
    const lugar = lugarInicialDe(sin, MERCADO);
    expect(lugar).toMatchObject({ nombre: "Personal Pay", tipo: "otro" });
    expect(faltaLaTasa(lugar)).toBe(true);
    expect(metaDesde(sin, lugar, HOY).lugar).toBeNull();

    const con = contada({ lugar: "Personal Pay", tasa: 30, tipo_tasa: "tea" });
    expect(faltaLaTasa(lugarInicialDe(con, null))).toBe(false);
    expect(porMes(con)).toBeCloseTo(462_424.55, 0);
  });

  it("al guardar lleva ids propios y el momento en que se cargó", () => {
    const m = paraGuardar(metaDesde(contada({ lugar: "Mercado Pago" }), MERCADO, HOY));
    expect(m).toMatchObject({ nombre: "Viaje a Bariloche", lugar: MERCADO, creada: HOY, aporteMensual: 0 });
    expect(m.id).not.toBe("borrador");
    expect(m.aportes).toHaveLength(1);
    expect(m.aportes[0]).toMatchObject({ monto: 300_000, fecha: HOY, instrumento: MERCADO });
    expect(m.aportes[0]!.id).not.toBe("inicial");
    expect(m.aportes[0]!.cargado).toBeTruthy();
  });
});

describe("Metas · Rindecito desde \"Contale tu meta\"", () => {
  const uso = { input_tokens: 1, output_tokens: 1 };
  const usar = (input: unknown) => ({ stop_reason: "tool_use", usage: uso, content: [{ type: "tool_use", id: "h1", name: "calcular_meta", input }] });
  const decir = (text: string) => ({ stop_reason: "end_turn", usage: uso, content: [{ type: "text", text }] });
  const nada = { texto: () => {}, descartar: () => {} };
  beforeEach(() => {
    ia.pedidos.length = 0;
    ia.respuestas.length = 0;
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  it("apenas entiende la meta la devuelve en datos: una sola vuelta y sin texto", async () => {
    ia.respuestas.push(usar(entrada({ lugar: "Mercado Pago" })));
    const r = await responder([{ rol: "usuario", texto: "Un viaje…" }], nada, { enMetas: true });
    expect(r).toEqual({ estado: "meta", meta: contada({ lugar: "Mercado Pago" }) });
    expect(ia.pedidos).toHaveLength(1);
    // Lo de Metas va después de lo que se guarda en la caché, y sin marca propia: el chat y Metas la comparten.
    expect(ia.pedidos[0]!.system.at(-1)).toEqual({ type: "text", text: EN_METAS });
    expect(ia.pedidos[0]!.system.filter((b) => b.cache_control)).toHaveLength(2);
  });

  it("si la cuenta no se puede hacer (la fecha es este mes), sigue y pregunta", async () => {
    ia.respuestas.push(usar(entrada({ meses: null, fecha: "2026-12" })), decir("¿Para qué otra fecha la querés?"));
    expect(await responder([{ rol: "usuario", texto: "Un viaje para este mes" }], nada, { enMetas: true })).toEqual({ estado: "ok", texto: "¿Para qué otra fecha la querés?" });
  });

  it("en el chat de siempre no cambia nada: hace la cuenta y contesta con texto", async () => {
    ia.respuestas.push(usar(entrada()), decir("Poné $ 474.240 por mes."));
    expect(await responder([{ rol: "usuario", texto: "Un viaje…" }], nada)).toEqual({ estado: "ok", texto: "Poné $ 474.240 por mes." });
    expect(ia.pedidos[0]!.system).toHaveLength(2);
  });
});

describe("Metas · el pedido desde el navegador", () => {
  const charla: TurnoCharla[] = [{ rol: "usuario", texto: "Un viaje" }];
  const responde = (cuerpo: string, status = 200) => {
    const f = vi.fn<(url: string, init: { body: string }) => Promise<Response>>(async () => new Response(cuerpo, { status }));
    vi.stubGlobal("fetch", f);
    return { cuerpo: () => JSON.parse(f.mock.calls[0]![1].body) as { pantalla?: string; mensajes: TurnoCharla[] } };
  };
  beforeEach(() => {
    sesion.actual = conSesion;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("avisa que viene de Metas y recibe la meta", async () => {
    const pedido = responde(`${JSON.stringify({ meta: contada(), quedan: 7 })}\n`);
    expect(await contarMeta(charla)).toEqual({ ok: true, meta: contada(), quedan: 7 });
    expect(pedido.cuerpo()).toEqual({ mensajes: charla, pantalla: "metas" });
  });

  it("si Rindecito pregunta algo, llega el texto firmado para seguir la charla", async () => {
    responde('{"t":"¿Cuánto "}\n{"t":"cuesta?"}\n{"fin":true,"texto":"¿Cuánto cuesta?","firma":"f","quedan":6}\n');
    expect(await contarMeta(charla)).toEqual({ ok: true, texto: "¿Cuánto cuesta?", firma: "f", quedan: 6 });
  });

  it("dice si falta ingresar o falta Pro, y no lo confunde con una falla", async () => {
    responde('{"error":"Rindecito es parte de Rinde Pro."}', 403);
    expect(await contarMeta(charla)).toMatchObject({ ok: false, acceso: "sin-pro" });
    responde('{"error":"Ya hiciste las 10 preguntas de hoy.","quedan":0}', 429);
    expect(await contarMeta(charla)).toEqual({ ok: false, error: "Ya hiciste las 10 preguntas de hoy.", quedan: 0, acceso: undefined });
    sesion.actual = null;
    expect(await contarMeta(charla)).toMatchObject({ ok: false, acceso: "sin-sesion" });
  });

  it("de una charla larga manda el final, y siempre empieza con una pregunta", async () => {
    const larga: TurnoCharla[] = Array.from({ length: 17 }, (_, i) => (i % 2 ? { rol: "rindecito", texto: `r${i}`, firma: "f" } : { rol: "usuario", texto: `p${i}` }));
    const pedido = responde('{"error":"x"}\n');
    await contarMeta(larga);
    expect(pedido.cuerpo().mensajes).toHaveLength(RINDECITO.preguntasPorCharla * 2 - 1);
    expect(pedido.cuerpo().mensajes[0]!.rol).toBe("usuario");
  });

  it("el chat de siempre no manda la pantalla", async () => {
    const pedido = responde('{"fin":true,"texto":"Hola","firma":"f","quedan":9}\n');
    expect(await preguntar(charla, () => {})).toEqual({ ok: true, texto: "Hola", firma: "f", quedan: 9 });
    expect(pedido.cuerpo()).toEqual({ mensajes: charla });
  });
});
