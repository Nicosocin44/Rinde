import { expect, test, type Page } from "@playwright/test";
import { vigilar } from "./ayudas";
import { metasGuardadas } from "./metas-guardadas";

const hoja = (page: Page) => page.getByRole("dialog");

async function abrirAMano(page: Page) {
  await page.goto("/calculadoras/metas");
  await page.getByRole("button", { name: "Prefiero armarla a mano" }).click();
  await expect(hoja(page).getByLabel("Qué querés lograr")).toBeVisible();
}
async function armar(page: Page, nombre: string, cuesta: string) {
  await abrirAMano(page);
  await hoja(page).getByLabel("Qué querés lograr").fill(nombre);
  await hoja(page).getByLabel("Cuánto cuesta hoy").fill(cuesta);
}
async function sumar(page: Page, monto: string) {
  await page.getByRole("button", { name: "Sumar plata" }).first().click();
  await hoja(page).getByLabel("Cuánto pusiste").fill(monto);
}

test("vuelve con una meta: suma plata, ve el avance, cambia el plan y la borra", async ({ page }) => {
  const errores = vigilar(page);
  await armar(page, "Viaje a Salta", "1200000");
  await hoja(page).getByRole("button", { name: "Guardar meta" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Viaje a Salta" })).toBeVisible();

  // Vuelve otro día: la página nueva la encuentra guardada.
  await page.goto("/calculadoras/metas");
  await page.getByText("Viaje a Salta").first().click();
  await sumar(page, "300000");
  await hoja(page).getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(hoja(page)).toHaveCount(0);
  await expect(page.locator("#metas")).toContainText("25");
  expect((await metasGuardadas(page))[0]!.aportes.map((a) => a.monto)).toEqual([300_000]);

  await page.getByRole("button", { name: "Más opciones de esta meta" }).click();
  await page.getByRole("button", { name: "Ajustar el plan" }).click();
  await hoja(page).getByLabel("Lo que podés poner por mes").fill("150000");
  await hoja(page).getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(hoja(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Más opciones de esta meta" }).click();
  await page.getByRole("button", { name: "Borrar la meta" }).click();
  await expect.poll(() => metasGuardadas(page)).toEqual([]);
  expect(errores).toEqual([]);
});

test("doble clic en Guardar meta no la crea dos veces", async ({ page }) => {
  await armar(page, "Auto", "9000000");
  // Dos clics pegados, antes de que la pantalla llegue a cambiar.
  await hoja(page).getByRole("button", { name: "Guardar meta" }).evaluate((b: HTMLButtonElement) => (b.click(), b.click()));
  await expect(page.getByRole("heading", { level: 1, name: "Auto" })).toBeVisible();
  await page.waitForTimeout(500);
  expect((await metasGuardadas(page)).map((m) => m.nombre)).toEqual(["Auto"]);
});

test("doble clic al sumar plata no la cuenta dos veces", async ({ page }) => {
  await armar(page, "Notebook", "2000000");
  await hoja(page).getByRole("button", { name: "Guardar meta" }).click();
  await sumar(page, "100000");
  await hoja(page).getByRole("button", { name: "Guardar", exact: true }).evaluate((b: HTMLButtonElement) => (b.click(), b.click()));
  await expect(hoja(page)).toHaveCount(0);
  await page.waitForTimeout(500);
  expect((await metasGuardadas(page))[0]!.aportes.map((a) => a.monto)).toEqual([100_000]);
});

test("dos pestañas: la plata cargada en una no se pierde al cargar en la otra", async ({ page, context }) => {
  await armar(page, "Fondo", "5000000");
  await hoja(page).getByRole("button", { name: "Guardar meta" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fondo" })).toBeVisible();
  const otra = await context.newPage();
  await otra.goto(page.url());
  await expect(otra.getByRole("heading", { level: 1, name: "Fondo" })).toBeVisible();

  await sumar(page, "100000");
  await hoja(page).getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(hoja(page)).toHaveCount(0);
  await sumar(otra, "250000");
  await hoja(otra).getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(hoja(otra)).toHaveCount(0);
  await expect.poll(async () => (await metasGuardadas(otra))[0]!.aportes.map((a) => a.monto).sort()).toEqual([100_000, 250_000]);
});

test("campos vacíos, montos raros, fechas futuras y emojis", async ({ page }) => {
  const errores = vigilar(page);
  await abrirAMano(page);
  const guardar = hoja(page).getByRole("button", { name: "Guardar meta" });
  await expect(guardar).toBeDisabled();
  const cuesta = hoja(page).getByLabel("Cuánto cuesta hoy");
  await cuesta.fill("-500");
  await expect(guardar).toBeDisabled();
  await cuesta.fill("999999999999999999999");
  await cuesta.blur();
  await expect(hoja(page)).not.toContainText(/NaN|Infinity|undefined/);
  await cuesta.fill("1000000");
  const raro = `<img src=x onerror="window.__xss=1"> ' OR 1=1 -- 🏖️ ñandú 😀`;
  await hoja(page).getByLabel("Qué querés lograr").fill(raro);
  await guardar.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("🏖️");
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();

  await sumar(page, "1000");
  const boton = hoja(page).getByRole("button", { name: "Guardar", exact: true });
  await hoja(page).getByLabel("Cuándo").fill("2099-01-01");
  await expect(boton).toBeDisabled();
  await hoja(page).getByLabel("Cuándo").fill("");
  await expect(boton).toBeDisabled();
  await hoja(page).getByLabel("Cuándo").fill("1990-01-01");
  await expect(boton).toBeEnabled();
  await hoja(page).getByLabel("Cuánto pusiste").fill("0");
  await expect(boton).toBeDisabled();
  expect(errores).toEqual([]);
});
