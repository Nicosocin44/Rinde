import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium as playwright, type Browser } from "playwright-core";
import type { Fuentes } from "./plantilla";

/**
 * HTML → PDF con Chromium. En Vercel usa el Chromium para funciones (@sparticuz/chromium); en la compu, el que instala
 * Playwright para los tests (`pnpm exec playwright install chromium`). Un navegador por tanda de informes.
 */

let fuentes: Promise<Fuentes> | null = null;

/** Las tipografías de la marca, en base64, para meterlas dentro del HTML (el PDF no puede ir a buscarlas a la web). */
export function cargarFuentes(): Promise<Fuentes> {
  const leer = (archivo: string) => readFile(path.join(process.cwd(), "src/lib/informe/fuentes", archivo)).then((b) => b.toString("base64"));
  return (fuentes ??= Promise.all([leer("bricolage.woff2"), leer("instrument.woff2"), leer("geist-mono.woff2")]).then(([display, cuerpo, mono]) => ({ display, cuerpo, mono })));
}

async function abrir(): Promise<Browser> {
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return playwright.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
  }
  return playwright.launch({ headless: true });
}

export type Impresora = { pdf: (html: string) => Promise<Buffer>; cerrar: () => Promise<void> };

/** Abre Chromium una vez y devuelve una función para imprimir cada informe. Hay que cerrarla al terminar. */
export async function abrirImpresora(): Promise<Impresora> {
  const navegador = await abrir();
  return {
    async pdf(html) {
      const pagina = await navegador.newPage({ viewport: { width: 794, height: 1123 } });
      try {
        await pagina.setContent(html, { waitUntil: "load" });
        await pagina.evaluate(async () => {
          await document.fonts.ready;
        });
        return await pagina.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
      } finally {
        await pagina.close();
      }
    },
    cerrar: () => navegador.close(),
  };
}
