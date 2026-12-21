import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import config from "../next.config";

/**
 * El 20/12/2026 el informe semanal no salió: en Vercel faltaba el browsers.json de playwright-core, que la librería lee al
 * cargarse con una ruta armada en el momento (Next no lo detecta solo). Estas pruebas cuidan lo que tiene que viajar con
 * las funciones que arman el PDF.
 */
describe("El informe semanal en Vercel", () => {
  const raiz = process.cwd();

  it("las rutas que arman el PDF llevan Chromium, el browsers.json de playwright-core y las tipografías", () => {
    const incluye = config.outputFileTracingIncludes ?? {};
    for (const ruta of ["/api/informe/enviar", "/api/informe/vista"]) {
      expect(incluye[ruta], ruta).toEqual(
        expect.arrayContaining(["./node_modules/@sparticuz/chromium/bin/**", "./node_modules/playwright-core/browsers.json", "./src/lib/informe/fuentes/**"]),
      );
    }
  });

  it("el browsers.json está donde se lo busca (si playwright-core lo cambia de lugar, avisa)", () => {
    expect(existsSync(path.join(raiz, "node_modules/playwright-core/browsers.json"))).toBe(true);
  });

  it("el PDF carga playwright-core recién al abrir el navegador, así una falla ahí no tumba todo el informe", () => {
    const codigo = readFileSync(path.join(raiz, "src/lib/informe/pdf.ts"), "utf8");
    const importaciones = codigo.match(/^import .* from "playwright-core";$/gm) ?? [];
    expect(importaciones.every((linea) => linea.startsWith("import type "))).toBe(true);
    expect(codigo).toContain('await import("playwright-core")');
  });
});
