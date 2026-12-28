import { expect, test } from "@playwright/test";

test("Cartera: cargar una posición", async ({ page }) => {
  await page.goto("/cartera");
  await page.evaluate(() => indexedDB.deleteDatabase("rinde-cartera"));
  await page.reload();

  // Primero se ve la cartera de ejemplo, rotulada.
  await expect(page.getByText("Datos de ejemplo").first()).toBeVisible();
  await expect(page.getByTestId("total-cartera")).toBeVisible();

  await page.getByTestId("abrir-cargar").click();
  await page.getByTestId("cargar-mano").click();
  const form = page.getByTestId("form-movimiento");
  await expect(form).toBeVisible();
  await form.getByRole("button", { name: "CEDEAR", exact: true }).click();
  await form.getByTestId("input-ticker").fill("AAPL");
  await form.getByLabel("Cantidad").fill("5");
  await form.getByLabel(/Precio por unidad/).fill("30000");
  await form.getByTestId("guardar-movimiento").click();

  // Al guardar, empieza la cartera propia: sin rótulo de ejemplo y con la posición cargada.
  await expect(page.getByTestId("posiciones")).toContainText("Apple");
  await expect(page.getByText("Datos de ejemplo")).toHaveCount(0);
  await expect(page.getByTestId("total-cartera")).toContainText(/\d/);
});

// Cada test arranca con un navegador limpio: se ve la cartera de ejemplo y los saldos a la vista.
test("Cartera: el ojo oculta los saldos y quedan ocultos al volver", async ({ page }) => {
  await page.goto("/cartera");
  const total = page.getByTestId("total-cartera");
  await expect(total).toContainText(/\d/);

  const ojo = page.getByTestId("ocultar-saldos");
  await expect(ojo).toHaveAttribute("aria-label", "Ocultar saldos");
  await ojo.click();
  await expect(ojo).toHaveAttribute("aria-pressed", "true");
  await expect(total).toContainText("Saldo oculto");
  // Las posiciones tampoco muestran importes (ni la cantidad ni el costo); los porcentajes quedan.
  await expect(page.getByTestId("posiciones")).not.toContainText(/\$\s?\d/);
  await expect(page.getByTestId("posiciones")).toContainText("%");

  await page.reload();
  await expect(page.getByTestId("ocultar-saldos")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("total-cartera")).toContainText("Saldo oculto");

  await page.getByTestId("ocultar-saldos").click();
  await expect(page.getByTestId("total-cartera")).toContainText(/\d/);
  await expect(page.getByTestId("total-cartera")).not.toContainText("Saldo oculto");
});

test("Cartera: el gráfico pasa a barras con el rendimiento de cada mes y vuelve a la línea", async ({ page }) => {
  await page.goto("/cartera");
  await page.getByRole("radiogroup", { name: "Qué ver" }).getByRole("radio", { name: "Cómo te fue" }).click();
  const tipo = page.getByRole("radiogroup", { name: "Tipo de gráfico" });
  await tipo.getByRole("radio", { name: "Barras" }).click();
  const barras = page.locator("svg[aria-label^='Rendimiento de cada mes']");
  await expect(barras).toBeVisible();
  await expect(page.getByText("Rendimiento de cada mes, en pesos")).toBeVisible();
  await expect(page.getByText(/\d+ de \d+ meses? en positivo/)).toBeVisible();
  // Cambia con la unidad.
  await page.getByRole("radiogroup", { name: "Unidad" }).getByRole("radio", { name: "Dólares" }).click();
  await expect(page.getByText("Rendimiento de cada mes, en dólares MEP")).toBeVisible();
  await tipo.getByRole("radio", { name: "Línea" }).click();
  await expect(barras).toHaveCount(0);
  await expect(page.getByText("Valor en dólares MEP")).toBeVisible();
});

test("Cartera: lo que tenés, te costó y ganás cierran, y cada activo muestra sus compras", async ({ page }) => {
  await page.goto("/cartera");
  const numero = (texto: string) => Number(texto.replace(/[^\d,−-]/g, "").replace("−", "-").replace(",", "."));
  const resumen = page.getByRole("region", { name: "Resumen de tu cartera" });
  await expect(page.getByTestId("ganancia-cartera")).toContainText(/\d/);
  const [costo, ganancia] = await Promise.all([
    resumen.getByText("Te costó").locator("xpath=following-sibling::dd/span[1]").innerText().then(numero),
    page.getByTestId("ganancia-cartera").locator("dd > span").first().innerText().then(numero),
  ]);
  const total = numero((await page.getByTestId("total-cartera").innerText()).replace(/\s/g, ""));
  expect(Math.abs(total - costo - ganancia)).toBeLessThanOrEqual(2); // el redondeo de cada cifra

  await page.getByTestId("posiciones").getByRole("button", { name: /Apple/ }).click();
  const detalle = page.getByTestId("detalle-activo");
  await expect(detalle.getByTestId("movimiento").first()).toContainText(/Pagaste \$/);
  await expect(detalle.getByTestId("movimiento").first()).toContainText(/desde entonces/);
  // La cartera de ejemplo no se borra.
  await expect(detalle.getByRole("button", { name: /^Borrar/ })).toHaveCount(0);
});
