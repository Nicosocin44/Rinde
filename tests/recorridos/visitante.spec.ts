import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { vigilar } from "./ayudas";

test("mira el dólar, las tasas y los mercados sin registrarse", async ({ page }) => {
  const errores = vigilar(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Principal" }).first();
  for (const [seccion, ruta, texto] of [["Dólar", /\/dolar/, /\$\s?1\.\d{3}/], ["Pesos", /\/pesos/, /\d+,\d+\s?%/], ["Mercados", /\/mercados/, /%/]] as const) {
    await menu.getByRole("link", { name: seccion }).click();
    await expect(page).toHaveURL(ruta);
    await expect(page.locator("main")).toContainText(texto);
  }
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("rinde-sesion"))).toBeNull();
  expect(errores).toEqual([]);
});

const rutas = readFileSync(join(__dirname, "..", "entorno", "rutas.txt"), "utf8").split("\n").map((r) => r.trim()).filter((r) => r.startsWith("/") && !r.startsWith("/api"));
for (let i = 0; i < rutas.length; i += 10) {
  test(`todas las pantallas abren sin errores ni números rotos (${i / 10 + 1})`, async ({ page }) => {
    const errores = vigilar(page);
    for (const r of rutas.slice(i, i + 10)) {
      const res = await page.goto(r);
      expect(res!.status(), r).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), r).toHaveCount(1);
      expect(await page.locator("body").innerText(), r).not.toMatch(/\bNaN\b|undefined|Infinity|\[object/);
      expect(errores, r).toEqual([]);
    }
  });
}

test("una dirección que no existe muestra la página de error del sitio, con 404", async ({ page }) => {
  const res = await page.goto("/no-existe");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("link", { name: /Inicio|Rinde/i }).first()).toBeVisible();
});
