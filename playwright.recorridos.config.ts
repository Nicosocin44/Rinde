import { defineConfig, devices } from "@playwright/test";

/**
 * Los recorridos completos (cuenta, metas, cartera, Pro y fuentes caídas) contra el sitio compilado, con una base de
 * prueba y las fuentes grabadas: nada sale de la compu. Antes, una vez por día: `pnpm entorno:grabar`.
 * Usa el Chrome instalado; `NAVEGADOR=firefox` o `webkit` si están los de Playwright.
 */
const otro = process.env.NAVEGADOR;
const navegador = otro
  ? { browserName: otro as "firefox" | "webkit", viewport: { width: 1280, height: 800 } }
  : { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1280, height: 800 } };
export default defineConfig({
  testDir: "tests/recorridos",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  // Cada test usa su propio usuario. Los de muchos pedidos a la vez van después, para no frenar a los otros, y los que
  // rompen las fuentes al final: eso lo ven todos.
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [["list"]],
  outputDir: ".shots/recorridos",
  use: { baseURL: "http://localhost:3100", actionTimeout: 8_000, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires", trace: "retain-on-failure" },
  projects: [
    { name: "recorridos", use: navegador, testIgnore: /al-final|a-la-vez/ },
    { name: "a-la-vez", use: navegador, testMatch: /a-la-vez/, fullyParallel: false, dependencies: ["recorridos"] },
    { name: "al-final", use: navegador, testMatch: /al-final/, dependencies: ["a-la-vez"] },
  ],
  webServer: { command: "node tests/entorno/levantar.mjs", url: "http://localhost:3100/api/buscar", reuseExistingServer: true, timeout: 120_000 },
});
