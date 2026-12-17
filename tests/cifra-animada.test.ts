import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NumberTicker } from "@/components/ui/number-ticker";

describe("La cifra que rueda", () => {
  it("quieta, en la página está el número y nada más (Google no lee 0123456789)", () => {
    const html = renderToStaticMarkup(createElement(NumberTicker, { texto: "1.654,35", valor: 1654.35 }));
    // De corrido, no un dígito por caja: con cajas, el buscador lee "1 . 6 5 4".
    expect(html).toMatch(/^<span[^>]*aria-label="1\.654,35"[^>]*>1\.654,35<\/span>$/);
  });
});
