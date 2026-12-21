import { describe, expect, it } from "vitest";
import { armarDolar } from "@/lib/instagram/dolar";
import {
  CAPTION_MAXIMO,
  cuentaDe,
  hayQueRenovar,
  limpiarCodigo,
  mensajeDeInstagram,
  revisarCaption,
  stateDeCookie,
  tokenCortoDe,
  tokenLargoDe,
  urlDeAutorizacion,
} from "@/lib/instagram/oauth";
import type { CotizacionDolar, ProveedorDolar } from "@/lib/data/types";

const DIA = 86_400_000;
/** Los montos llevan espacio duro entre el signo y el número: acá se comparan con espacio común. */
const plano = <T>(x: T): T => JSON.parse(JSON.stringify(x).replace(/\u00a0/g, " ")) as T;

describe("conexión con Instagram", () => {
  it("arma el link para autorizar con los permisos separados por coma", () => {
    const url = new URL(urlDeAutorizacion({ appId: "123", redirectUri: "https://www.donderinde.com.ar/api/instagram/callback", state: "abc" }));
    expect(url.origin + url.pathname).toBe("https://www.instagram.com/oauth/authorize");
    expect(url.searchParams.get("client_id")).toBe("123");
    expect(url.searchParams.get("redirect_uri")).toBe("https://www.donderinde.com.ar/api/instagram/callback");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("scope")).toBe("instagram_business_basic,instagram_business_content_publish");
    expect(url.searchParams.get("state")).toBe("abc");
  });

  it("le saca al código el #_ que agrega Instagram", () => {
    expect(limpiarCodigo("AQBx-abc#_")).toBe("AQBx-abc");
    expect(limpiarCodigo("AQBx-abc")).toBe("AQBx-abc");
  });

  it("solo acepta un state con forma de state en la cookie", () => {
    expect(stateDeCookie("a".repeat(32))).toBe("a".repeat(32));
    expect(stateDeCookie("corto")).toBeNull();
    expect(stateDeCookie("con espacios y más de dieciséis")).toBeNull();
    expect(stateDeCookie(undefined)).toBeNull();
  });

  it("lee el token corto con o sin el envoltorio data[]", () => {
    expect(tokenCortoDe({ data: [{ access_token: "IGQ1", user_id: "1789", permissions: "instagram_business_basic" }] })).toBe("IGQ1");
    expect(tokenCortoDe({ access_token: "IGQ2", user_id: 1789 })).toBe("IGQ2");
    expect(tokenCortoDe({ data: [] })).toBeNull();
    expect(tokenCortoDe({ error_message: "nope" })).toBeNull();
  });

  it("calcula el vencimiento del token de 60 días", () => {
    const ahora = new Date("2026-12-20T12:00:00Z");
    const t = tokenLargoDe({ access_token: "IGQL", token_type: "bearer", expires_in: 5_183_944 }, ahora);
    expect(t?.access).toBe("IGQL");
    expect(t?.vence.toISOString()).toBe(new Date(ahora.getTime() + 5_183_944_000).toISOString());
    expect(tokenLargoDe({ access_token: "IGQL" }, ahora)).toBeNull();
  });

  it("lee la cuenta del token: el user_id de la cuenta profesional y el @", () => {
    expect(cuentaDe({ data: [{ user_id: "17841400000000000", username: "donde.rinde" }] })).toEqual({ igUserId: "17841400000000000", usuario: "donde.rinde" });
    expect(cuentaDe({ id: "999", user_id: 17841400000000, username: "donde.rinde" })).toEqual({ igUserId: "17841400000000", usuario: "donde.rinde" });
    expect(cuentaDe({ id: "999" })).toBeNull();
  });

  it("renueva el token cuando le quedan menos de 45 días y ya pasaron 24 horas", () => {
    const ahora = new Date("2026-12-20T12:00:00Z");
    const hace = (dias: number) => new Date(ahora.getTime() - dias * DIA);
    const en = (dias: number) => new Date(ahora.getTime() + dias * DIA);
    expect(hayQueRenovar(en(40), hace(20), ahora)).toBe(true);
    expect(hayQueRenovar(en(55), hace(5), ahora)).toBe(false);
    expect(hayQueRenovar(en(40), new Date(ahora.getTime() - 3_600_000), ahora)).toBe(false);
    expect(hayQueRenovar(hace(1), hace(61), ahora)).toBe(false);
  });

  it("revisa el texto del post con los límites de Instagram", () => {
    expect(revisarCaption("  El dólar hoy  ")).toEqual({ ok: true, texto: "El dólar hoy" });
    expect(revisarCaption("")).toMatchObject({ ok: false });
    expect(revisarCaption(42)).toMatchObject({ ok: false });
    expect(revisarCaption("a".repeat(CAPTION_MAXIMO))).toMatchObject({ ok: true });
    expect(revisarCaption("a".repeat(CAPTION_MAXIMO + 1))).toMatchObject({ ok: false });
    const hashtags = (n: number) => Array.from({ length: n }, (_, i) => `#tag${i}`).join(" ");
    expect(revisarCaption(hashtags(30))).toMatchObject({ ok: true });
    expect(revisarCaption(hashtags(31))).toMatchObject({ ok: false });
    const menciones = (n: number) => Array.from({ length: n }, (_, i) => `@cuenta${i}`).join(" ");
    expect(revisarCaption(menciones(20))).toMatchObject({ ok: true });
    expect(revisarCaption(menciones(21))).toMatchObject({ ok: false });
    expect(revisarCaption("Escribinos a info@donderinde.com.ar")).toMatchObject({ ok: true });
  });

  it("traduce los errores de Instagram", () => {
    expect(mensajeDeInstagram(400, { error: { message: "Error validating access token", code: 190 } })).toMatch(/Volvé a conectar/);
    expect(mensajeDeInstagram(400, { error: { message: "x", code: 9, error_subcode: 2207042 } })).toMatch(/más posts por hoy/);
    expect(mensajeDeInstagram(400, { error: { message: "x", code: 36003, error_subcode: 2207009 } })).toMatch(/proporción/);
    expect(mensajeDeInstagram(400, { error_type: "OAuthException", code: 400, error_message: "Invalid redirect_uri" })).toBe("Instagram respondió 400: Invalid redirect_uri.");
    expect(mensajeDeInstagram(500, null)).toBe("Instagram respondió 500.");
  });
});

const cotizacion = (id: CotizacionDolar["id"], nombre: string, venta: number, brecha: number | null): CotizacionDolar => ({
  id,
  nombre,
  descripcion: "",
  venta,
  compra: venta - 20,
  variacion: null,
  brecha,
  serie: [],
  asOf: "2026-12-18T16:00:00Z",
});

const proveedor = { id: "x", nombre: "Banco Ejemplo", tipo: "banco", compras: 1210.5, vendes: 1160 } as ProveedorDolar;

describe("el dólar del día", () => {
  const cotizaciones = [
    cotizacion("oficial", "Oficial", 1200, null),
    cotizacion("mep", "MEP", 1250.75, 0.0423),
    cotizacion("blue", "Blue", 1290, 0.075),
    cotizacion("cripto", "Cripto", 1265.4, 0.0545),
    cotizacion("tarjeta", "Tarjeta", 1560, 0.3),
  ];

  it("pone el MEP grande y el oficial, el blue y el cripto abajo", () => {
    const p = plano(armarDolar(cotizaciones, proveedor));
    expect(p?.contenido.etiqueta).toBe("Dólar MEP · 18 dic");
    expect(p?.contenido.cifra).toBe("$ 1.250,75");
    expect(p?.contenido.color).toBe("verde");
    expect(p?.contenido.detalle).toBe("Brecha con el oficial: 4,2 %");
    expect(p?.contenido.filas).toEqual([
      { k: "Oficial", v: "$ 1.200" },
      { k: "Blue", v: "$ 1.290" },
      { k: "Cripto", v: "$ 1.265" },
    ]);
  });

  it("arma el texto con las cotizaciones, dónde sale más barato y el aviso", () => {
    const p = plano(armarDolar(cotizaciones, proveedor));
    expect(p?.caption.split("\n")[0]).toBe("El dólar del viernes 18 de diciembre:");
    expect(p?.caption).toContain("MEP: $ 1.250,75");
    expect(p?.caption).toContain("Blue: $ 1.290,00");
    expect(p?.caption).toContain("Banco Ejemplo, a $ 1.210,50");
    expect(p?.caption).toContain("No es una recomendación de inversión.");
    expect(p?.caption).not.toContain("Tarjeta");
    expect(revisarCaption(p?.caption).ok).toBe(true);
    expect(p?.alt).toMatch(/^Placa de Rinde con el dólar MEP a \$ 1\.250,75/);
  });

  it("sin el ranking, manda a la bio; sin el MEP, no hay pieza", () => {
    expect(armarDolar(cotizaciones, null)?.caption).toContain("Todas las cotizaciones están en el link de la bio.");
    expect(armarDolar(cotizaciones.filter((c) => c.id !== "mep"), proveedor)).toBeNull();
  });
});
