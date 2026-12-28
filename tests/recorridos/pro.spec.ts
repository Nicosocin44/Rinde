import { expect, test, type Page } from "@playwright/test";
import { darPro, idDe, ingresar, mailNuevo, mercadoPago } from "./ayudas";

const modo = (page: Page, m: "pro" | "simple") => expect(page.locator("html")).toHaveAttribute("data-modo", m);
const boton = (page: Page, nombre: "Simple" | "Pro") => page.getByRole("radiogroup", { name: "Nivel de detalle" }).getByRole("radio", { name: nombre });

async function salir(page: Page) {
  await page.getByRole("button", { name: "Tu cuenta" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByTestId("panel-tu-cuenta")).toBeHidden();
}

/** El modo apenas carga la página, antes de que corra nada más que el script de preferencias. */
async function alAbrir(page: Page) {
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => document.body !== null);
  return page.locator("html").getAttribute("data-modo");
}

test("con Rinde Pro, ingresar ya lo deja en modo Pro", async ({ page }) => {
  const email = mailNuevo("con-pro");
  await page.goto("/pesos");
  await ingresar(page, email);
  await modo(page, "simple");
  await darPro(email);
  await salir(page);

  await ingresar(page, email);
  await modo(page, "pro");
  await expect(page.getByTestId("cartel-pro")).toHaveCount(0);
  expect(await alAbrir(page)).toBe("pro");

  // Si elige Simple, se respeta al volver…
  await boton(page, "Simple").click();
  await modo(page, "simple");
  expect(await alAbrir(page)).toBe("simple");
  // …hasta que sale. Afuera es Simple, y al ingresar de nuevo es Pro.
  await salir(page);
  await modo(page, "simple");
  await ingresar(page, email);
  await modo(page, "pro");
});

test("lo pagó desde otro dispositivo: acá, donde ya estaba en su cuenta, pasa a Pro", async ({ page }) => {
  const email = mailNuevo("otro-dispositivo");
  await page.goto("/pesos");
  await ingresar(page, email);
  await darPro(email);
  // Toca Pro: en vez del cartel para pagar, queda en modo Pro.
  await boton(page, "Pro").click();
  await modo(page, "pro");
  await expect(page.getByTestId("cartel-pro")).toBeHidden();
  // Y sin tocar nada, al otro día (sin la copia ni la respuesta de hoy).
  await page.evaluate(() => ["rinde:pro", "rinde:sin-pro", "rinde:modo-elegido"].forEach((k) => localStorage.removeItem(k)));
  expect(await alAbrir(page)).toBe("simple");
  await modo(page, "pro");
});

test("sin Rinde Pro, ingresar queda en Simple y tocar Pro muestra el cartel para pagar", async ({ page }) => {
  await page.goto("/pesos");
  await ingresar(page, mailNuevo("sin-pro"));
  await modo(page, "simple");
  await boton(page, "Pro").click();
  await expect(page.getByTestId("pagar-pro")).toBeVisible();
  await modo(page, "simple");
});

test("al volver de pagar en Mercado Pago ya está en modo Pro", async ({ page }) => {
  const email = mailNuevo("recien-paga");
  await page.goto("/pesos");
  await ingresar(page, email);
  const id = await idDe(email);
  const token = await page.evaluate(() => (JSON.parse(localStorage.getItem("rinde-sesion")!) as { access_token: string }).access_token);
  expect((await page.request.post("/api/pro/suscribirse", { data: { email }, headers: { authorization: `Bearer ${token}` } })).ok()).toBe(true);
  await mercadoPago({ autorizar: (await mercadoPago()).suscripciones.find((s) => s.external_reference === id)!.id });

  await page.goto("/pesos?pro=listo");
  const cartel = page.getByTestId("con-pro");
  await expect(cartel).toContainText("Se renueva solo cada mes");
  await modo(page, "pro");
  await expect(page.getByRole("button", { name: "Pasar a modo Pro" })).toHaveCount(0);
  await cartel.getByRole("button", { name: "Listo" }).click();
  await expect(cartel).toBeHidden();
  expect(await alAbrir(page)).toBe("pro");
});
