import { describe, expect, it } from "vitest";
import { listaDeEmails, mismoState } from "@/lib/admin/comun";
import { challengeDe, crearPkce, desempaquetarCookie, empaquetarCookie, mensajeDeX, tokensDe, urlDeAutorizacion } from "@/lib/x/oauth";
import { LARGO_MAXIMO, largoParaX, revisarTexto, tieneLink } from "@/lib/x/texto";

describe("PKCE", () => {
  it("el challenge es el SHA-256 del verificador en base64url (vector NIST de 'abc')", () => {
    expect(Buffer.from(challengeDe("abc"), "base64url").toString("hex")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("genera un verificador de 43 a 128 caracteres válidos, distinto cada vez", () => {
    const a = crearPkce();
    const b = crearPkce();
    expect(a.verifier).toMatch(/^[\w-]{43,128}$/);
    expect(a.state).toMatch(/^[\w-]{16,128}$/);
    expect(a.challenge).toBe(challengeDe(a.verifier));
    expect(a.verifier).not.toBe(b.verifier);
    expect(a.state).not.toBe(b.state);
  });
});

describe("link para autorizar", () => {
  const url = new URL(urlDeAutorizacion({ clientId: "cid", redirectUri: "https://www.donderinde.com.ar/api/x/callback", state: "st", challenge: "ch" }));

  it("va a x.com con todos los parámetros de OAuth 2.0 con PKCE", () => {
    expect(url.origin + url.pathname).toBe("https://x.com/i/oauth2/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      response_type: "code",
      client_id: "cid",
      redirect_uri: "https://www.donderinde.com.ar/api/x/callback",
      scope: "tweet.read tweet.write users.read offline.access",
      state: "st",
      code_challenge: "ch",
      code_challenge_method: "S256",
    });
  });

  it("escribe los espacios del scope como %20", () => {
    expect(url.search).toContain("scope=tweet.read%20tweet.write%20users.read%20offline.access");
  });
});

describe("cookie del viaje a X", () => {
  it("guarda y recupera state y verificador", () => {
    const { state, verifier } = crearPkce();
    expect(desempaquetarCookie(empaquetarCookie(state, verifier))).toEqual({ state, verifier });
  });

  it("rechaza cookies vacías o adulteradas", () => {
    expect(desempaquetarCookie(undefined)).toBeNull();
    expect(desempaquetarCookie("")).toBeNull();
    expect(desempaquetarCookie("corto.corto")).toBeNull();
    expect(desempaquetarCookie(`${"a".repeat(20)}.${"b".repeat(50)}.extra`)).toBeNull();
  });

  it("compara el state completo", () => {
    expect(mismoState("abc", "abc")).toBe(true);
    expect(mismoState("abc", "abd")).toBe(false);
    expect(mismoState("abc", "abcd")).toBe(false);
  });
});

describe("tokens", () => {
  const ahora = new Date("2026-12-20T12:00:00Z");

  it("lee la respuesta de X y deja 5 minutos de margen antes del vencimiento", () => {
    const t = tokensDe({ token_type: "bearer", expires_in: 7200, access_token: "acc", scope: "tweet.write", refresh_token: "ref" }, ahora);
    expect(t).toEqual({ access: "acc", refresh: "ref", vence: new Date("2026-12-20T13:55:00Z") });
  });

  it("si X no manda refresh token nuevo, sigue el anterior", () => {
    expect(tokensDe({ expires_in: 7200, access_token: "acc2" }, ahora, "ref-viejo")?.refresh).toBe("ref-viejo");
  });

  it("sin refresh token ni anterior, o con una respuesta rara, no hay tokens", () => {
    expect(tokensDe({ expires_in: 7200, access_token: "acc" }, ahora)).toBeNull();
    expect(tokensDe({ error: "invalid_request" }, ahora)).toBeNull();
    expect(tokensDe(null, ahora)).toBeNull();
  });
});

describe("texto del post", () => {
  it("cuenta cada link como 23 caracteres", () => {
    expect(largoParaX("Mirá https://www.donderinde.com.ar/pesos/billeteras?orden=tna")).toBe(5 + 23);
    expect(largoParaX("ñandú")).toBe(5);
  });

  it("acepta hasta 280 y avisa cuánto se pasó", () => {
    expect(revisarTexto("a".repeat(LARGO_MAXIMO))).toEqual({ ok: true, texto: "a".repeat(LARGO_MAXIMO) });
    expect(revisarTexto("a".repeat(281))).toEqual({ ok: false, error: "Tiene 281 caracteres: X acepta hasta 280." });
    expect(revisarTexto("  ")).toEqual({ ok: false, error: "Escribí el texto del post." });
    expect(revisarTexto(42)).toEqual({ ok: false, error: "Escribí el texto del post." });
    expect(revisarTexto("  hola  ")).toEqual({ ok: true, texto: "hola" });
  });

  it("detecta links, también los dominios sueltos que X convierte en link", () => {
    expect(tieneLink("Mirá https://x.com")).toBe(true);
    expect(tieneLink("Entrá a donderinde.com.ar")).toBe(true);
    expect(tieneLink("TNA y TEA no son lo mismo. 30 % TNA → 34,5 % TEA.")).toBe(false);
  });
});

describe("equipo y errores", () => {
  it("la lista de mails ignora espacios, mayúsculas y comas de más", () => {
    expect(listaDeEmails(" Uno@Mail.com, dos@mail.com ,,")).toEqual(["uno@mail.com", "dos@mail.com"]);
    expect(listaDeEmails(undefined)).toEqual([]);
  });

  it("traduce los errores comunes de X", () => {
    expect(mensajeDeX(401, null)).toMatch(/Volvé a conectar/);
    expect(mensajeDeX(402, null)).toMatch(/no tiene crédito/);
    expect(mensajeDeX(403, { type: "https://api.x.com/2/problems/credits-depleted" })).toMatch(/no tiene crédito/);
    expect(mensajeDeX(403, { detail: "You are not allowed to create a Tweet with duplicate content." })).toBe("X no deja publicar dos veces el mismo texto.");
    expect(mensajeDeX(429, {})).toMatch(/frenó/);
    expect(mensajeDeX(500, { title: "Internal Error" })).toBe("X respondió 500: Internal Error.");
  });
});
