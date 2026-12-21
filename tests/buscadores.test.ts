import { describe, expect, it } from "vitest";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";
import config from "../next.config";

describe("Buscadores que reciben el título arriba de todo (htmlLimitedBots)", () => {
  const lista = config.htmlLimitedBots as RegExp;

  it("incluye a Googlebot, de computadora y de celular", () => {
    expect(lista.test("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(lista.test("Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) AppleWebKit/537.36 Chrome/141.0 Mobile Safari/537.36 (compatible; Googlebot/2.1)")).toBe(true);
  });

  it("tiene todos los de la lista de Next (si Next suma uno, se agrega)", () => {
    const nuestros = new Set(lista.source.split("|"));
    expect(HTML_LIMITED_BOT_UA_RE.source.split("|").filter((b) => !nuestros.has(b))).toEqual([]);
  });

  it("un navegador común no entra", () => {
    expect(lista.test("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36")).toBe(false);
  });
});
