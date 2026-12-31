import { createHmac } from "node:crypto";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { LIMITE_PRO } from "@/lib/alertas/evaluar";
import { FOTOS } from "@/lib/cartera/fotos/reglas";
import { BENEFICIOS_PRO } from "@/lib/pro/beneficios";
import { esPro, hayQuePreguntarPro, mensajeCanje, normalizarCodigo, sincronizar, type Preapproval, type Suscripcion } from "@/lib/pro/estado";
import { firmaValida } from "@/lib/pro/mercadopago";
import { RINDECITO } from "@/lib/rindecito/reglas";

const AHORA = new Date("2026-12-15T12:00:00Z");
const DIA = 86_400_000;
const en = (dias: number) => new Date(AHORA.getTime() + dias * DIA).toISOString();
const mp = (x: Partial<Preapproval>): Preapproval => ({ id: "pre-1", status: "authorized", external_reference: "u", next_payment_date: en(30), ...x });
const fila = (x: Partial<Suscripcion>): Suscripcion => ({ origen: "mercadopago", estado: "activa", vence: en(10), mp_preapproval_id: "pre-1", codigo: null, ...x });

describe("esPro", () => {
  it("sin fila o pendiente: no", () => {
    expect(esPro(null, AHORA)).toBe(false);
    expect(esPro(fila({ estado: "pendiente", vence: en(10) }), AHORA)).toBe(false);
  });
  it("vigente hasta la fecha de vencimiento, también cancelada o pausada", () => {
    expect(esPro(fila({}), AHORA)).toBe(true);
    expect(esPro(fila({ estado: "cancelada" }), AHORA)).toBe(true);
    expect(esPro(fila({ estado: "pausada", vence: en(-1) }), AHORA)).toBe(false);
  });
  it("sin vencimiento solo con código", () => {
    expect(esPro(fila({ origen: "codigo", vence: null, mp_preapproval_id: null }), AHORA)).toBe(true);
    expect(esPro(fila({ vence: null }), AHORA)).toBe(false);
  });
});

describe("con Rinde Pro se ve el modo Pro sin elegirlo", () => {
  const caso = { modoElegido: null, haySesion: true, copiaVigente: false, sinProHacePoco: false };
  it("está en su cuenta y al navegador le falta la copia: se le pregunta a la base", () => {
    expect(hayQuePreguntarPro(caso)).toBe(true);
    expect(hayQuePreguntarPro({ ...caso, modoElegido: "pro" })).toBe(true);
  });
  it("no pregunta si eligió Simple, si no entró, si la copia sirve o si la base ya contestó hoy que no", () => {
    expect(hayQuePreguntarPro({ ...caso, modoElegido: "simple" })).toBe(false);
    expect(hayQuePreguntarPro({ ...caso, haySesion: false })).toBe(false);
    expect(hayQuePreguntarPro({ ...caso, copiaVigente: true })).toBe(false);
    expect(hayQuePreguntarPro({ ...caso, sinProHacePoco: true })).toBe(false);
  });

  it("antes de pintar: Pro con una copia vigente, salvo que haya elegido Simple", async () => {
    vi.stubEnv("NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY", "prueba");
    vi.resetModules();
    const { SCRIPT_PREFERENCIAS } = await import("@/lib/preferencias");
    vi.unstubAllEnvs();
    vi.resetModules();
    const modo = (guardado: Record<string, string>, search = "") => {
      const documentElement = { dataset: {} as Record<string, string> };
      runInNewContext(SCRIPT_PREFERENCIAS, { document: { documentElement }, location: { search }, URLSearchParams, matchMedia: () => ({ matches: false }), localStorage: { getItem: (k: string) => guardado[k] ?? null } });
      return documentElement.dataset.modo;
    };
    const copia = (vence: string | null) => JSON.stringify({ vence, verificado: 0 });
    const manana = copia(new Date(Date.now() + DIA).toISOString());
    const ayer = copia(new Date(Date.now() - DIA).toISOString());
    expect(modo({ "rinde:pro": manana })).toBe("pro");
    expect(modo({ "rinde:pro": copia(null) })).toBe("pro");
    expect(modo({ "rinde:pro": manana, "rinde:modo-elegido": "simple" })).toBe("simple");
    // El "simple" que quedaba guardado al salir de la cuenta (antes del 28/12/2026) no cuenta como elección.
    expect(modo({ "rinde:pro": manana, "rinde:modo": "simple" })).toBe("pro");
    expect(modo({ "rinde:pro": ayer, "rinde:modo-elegido": "pro" })).toBe("simple");
    expect(modo({ "rinde:modo-elegido": "pro" })).toBe("simple");
    expect(modo({}, "?modo=pro")).toBe("simple");
  });
});

describe("sincronizar con Mercado Pago", () => {
  it("autorizada: Pro hasta el próximo cobro más la gracia", () => {
    expect(sincronizar(null, mp({}), 3, AHORA)).toEqual(fila({ vence: en(33) }));
  });
  it("pendiente sin nada antes: queda pendiente, sin Pro", () => {
    const r = sincronizar(null, mp({ status: "pending" }), 3, AHORA);
    expect(r?.estado).toBe("pendiente");
    expect(esPro(r, AHORA)).toBe(false);
  });
  it("cancelada: conserva los días pagados, no los extiende", () => {
    expect(sincronizar(fila({ vence: en(20) }), mp({ status: "cancelled", next_payment_date: en(50) }), 3, AHORA)).toEqual(fila({ estado: "cancelada", vence: en(20) }));
  });
  it("otra suscripción pendiente o cancelada no pisa un Pro vigente", () => {
    expect(sincronizar(fila({}), mp({ id: "pre-2", status: "pending" }), 3, AHORA)).toBeNull();
    expect(sincronizar(fila({ origen: "codigo", mp_preapproval_id: null, codigo: "RINDE-AAAA-AAAA" }), mp({ id: "pre-2", status: "cancelled" }), 3, AHORA)).toBeNull();
  });
  it("una suscripción nueva pendiente reemplaza a una vieja ya vencida", () => {
    const r = sincronizar(fila({ estado: "cancelada", vence: en(-5) }), mp({ id: "pre-2", status: "pending" }), 3, AHORA);
    expect(r?.mp_preapproval_id).toBe("pre-2");
    expect(r?.estado).toBe("pendiente");
  });
  it("la misma suscripción no vuelve a pendiente", () => {
    expect(sincronizar(fila({}), mp({ status: "pending" }), 3, AHORA)).toBeNull();
  });
  it("pagar con días de un código vigente no los pierde", () => {
    const r = sincronizar(fila({ origen: "codigo", vence: en(60), mp_preapproval_id: null, codigo: "X" }), mp({}), 3, AHORA);
    expect(r).toEqual(fila({ vence: en(60) }));
  });
  it("con Pro para siempre no hace falta guardar el pago", () => {
    expect(sincronizar(fila({ origen: "codigo", vence: null, mp_preapproval_id: null, codigo: "X" }), mp({}), 3, AHORA)).toBeNull();
  });
  it("sin cambios: null (no escribe)", () => {
    expect(sincronizar(fila({ vence: en(33) }), mp({}), 3, AHORA)).toBeNull();
  });
});

describe("códigos", () => {
  it("normaliza como se escriba", () => {
    expect(normalizarCodigo(" rinde-ac3d-ef4g ")).toBe("RINDE-AC3D-EF4G");
    expect(normalizarCodigo("ac3d ef4g")).toBe("RINDE-AC3D-EF4G");
    expect(normalizarCodigo("RINDEAC3DEF4G")).toBe("RINDE-AC3D-EF4G");
  });
  it("traduce los errores de la base", () => {
    expect(mensajeCanje({ message: "codigo_agotado" })).toMatch(/todas las veces/);
    expect(mensajeCanje({ message: "otra cosa" })).toMatch(/No pudimos/);
  });
});

describe("firma del webhook", () => {
  const secreto = "clave";
  const firmar = (manifiesto: string) => createHmac("sha256", secreto).update(manifiesto).digest("hex");
  it("acepta la firma correcta y rechaza otra", () => {
    const v1 = firmar("id:123;request-id:abc;ts:1700;");
    expect(firmaValida({ firma: `ts=1700,v1=${v1}`, requestId: "abc", dataId: "123", secreto })).toBe(true);
    expect(firmaValida({ firma: `ts=1701,v1=${v1}`, requestId: "abc", dataId: "123", secreto })).toBe(false);
    expect(firmaValida({ firma: null, requestId: "abc", dataId: "123", secreto })).toBe(false);
  });
  it("el id alfanumérico va en minúsculas", () => {
    const v1 = firmar("id:2c938084abc;ts:1700;");
    expect(firmaValida({ firma: `ts=1700,v1=${v1}`, requestId: null, dataId: "2C938084ABC", secreto })).toBe(true);
  });
});

describe("pedidos a Mercado Pago", () => {
  it("reintenta si responde 429 y no repite un POST ante un 500", async () => {
    const { obtenerSuscripcion, crearSuscripcion, ErrorMercadoPago } = await import("@/lib/pro/mercadopago");
    const original = globalThis.fetch;
    process.env.MERCADOPAGO_ACCESS_TOKEN = "TEST-token";
    let llamadas = 0;
    try {
      globalThis.fetch = (async () => {
        llamadas++;
        if (llamadas === 1) return new Response('{"message":"local_rate_limited"}', { status: 429, headers: { "retry-after": "0" } });
        return Response.json({ id: "pre-1", status: "authorized", external_reference: "u", next_payment_date: "2027-01-15T00:00:00Z" });
      }) as typeof fetch;
      const r = await obtenerSuscripcion("pre-1");
      expect(r.status).toBe("authorized");
      expect(llamadas).toBe(2);

      llamadas = 0;
      globalThis.fetch = (async () => {
        llamadas++;
        return new Response("error", { status: 500 });
      }) as typeof fetch;
      await expect(crearSuscripcion({ userId: "u", email: "a@b.com", volverA: "https://x" })).rejects.toBeInstanceOf(ErrorMercadoPago);
      expect(llamadas).toBe(1);
    } finally {
      globalThis.fetch = original;
      delete process.env.MERCADOPAGO_ACCESS_TOKEN;
    }
  }, 10_000);
});

describe("webhook", () => {
  it("con firma que no coincide, procesa igual (consulta a Mercado Pago) y lo anota", async () => {
    const { POST } = await import("@/app/api/pro/webhook/route");
    const original = globalThis.fetch;
    const avisos: string[] = [];
    const warn = console.warn;
    process.env.MERCADOPAGO_WEBHOOK_SECRET = "clave";
    process.env.MERCADOPAGO_ACCESS_TOKEN = "TEST-token";
    const pedidos: string[] = [];
    try {
      console.warn = (...a: unknown[]) => void avisos.push(a.join(" "));
      globalThis.fetch = (async (u: string) => {
        pedidos.push(String(u));
        return new Response('{"message":"not found"}', { status: 404 });
      }) as typeof fetch;
      const res = await POST(new Request("https://x/api/pro/webhook?type=subscription_preapproval&data.id=abc123", { method: "POST", body: "{}", headers: { "x-signature": "ts=1,v1=00" } }));
      expect(res.status).toBe(200);
      expect(pedidos.some((p) => p.includes("/preapproval/abc123"))).toBe(true);
      expect(avisos.join()).toMatch(/firma no coincide/);
      expect(avisos.join()).not.toMatch(/clave/);
    } finally {
      globalThis.fetch = original;
      console.warn = warn;
      delete process.env.MERCADOPAGO_WEBHOOK_SECRET;
      delete process.env.MERCADOPAGO_ACCESS_TOKEN;
    }
  });
});

describe("cartel de Rinde Pro", () => {
  const detalle = (titulo: RegExp) => BENEFICIOS_PRO.find((b) => titulo.test(b.titulo))?.detalle ?? "";

  it("nombra todo lo que hoy es solo de Pro, con los topes que se controlan de verdad", () => {
    expect(detalle(/Rindecito/)).toContain(`${RINDECITO.preguntasPorDia} preguntas por día`);
    expect(detalle(/cartera con una foto/)).toContain(`Hasta ${FOTOS.porDia} por día`);
    expect(detalle(/Alertas por mail/)).toContain(`Hasta ${LIMITE_PRO}`);
    expect(detalle(/Informe semanal/)).toContain("tu cartera");
  });
});
