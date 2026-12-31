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

  // Con su cartera cargada, el encabezado se achica (y al volver a entrar ya abre así): lo primero es su plata.
  const bajada = page.getByText("Todo lo que tenés, junto");
  await expect(bajada).toBeHidden();
  await page.reload({ waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1, name: "Mi cartera" })).toBeVisible();
  await expect(bajada).toBeHidden();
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

test("Cartera: el gráfico está arriba, con el total, y cambia de moneda y de rango", async ({ page }) => {
  await page.goto("/cartera");
  const resumen = page.getByRole("region", { name: "Resumen de tu cartera" });
  const grafico = resumen.getByRole("region", { name: "Gráfico de tu cartera" });
  await expect(grafico.getByRole("heading", { name: /^Cuánto venías (ganando|perdiendo)$/ })).toBeVisible();
  const rango = grafico.getByRole("radiogroup", { name: "Rango" });
  await expect(rango.getByRole("radio", { name: "Máx" })).toHaveAttribute("aria-checked", "true");
  await rango.getByRole("radio", { name: "3M" }).click();
  await expect(rango.getByRole("radio", { name: "3M" })).toHaveAttribute("aria-checked", "true");

  // Al recorrerlo dice la fecha y cuánto ganabas ese día, en la moneda elegida, y la cuenta cierra.
  await resumen.getByRole("radiogroup", { name: "Unidad" }).getByRole("radio", { name: "Dólares" }).click();
  // En dólares el ejemplo puede perder, según el día: el título lo dice.
  const linea = grafico.getByRole("slider", { name: /^Cuánto venías (ganando|perdiendo)$/ });
  const caja = (await linea.boundingBox())!;
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await expect(grafico.getByRole("heading")).toHaveText(/^El \d+.+ (ganabas|perdías) US\$\s?\d/);
  await expect(grafico.getByText(/^Tenías US\$.+ y te había costado US\$/)).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(grafico.getByRole("heading")).toHaveText(/^Cuánto venías (ganando|perdiendo)$/);

  // Con el teclado también, y el último punto es el «Ganás» de al lado.
  await linea.focus();
  await page.keyboard.press("End");
  const ganas = (await page.getByTestId("ganancia-cartera").locator("dd > span").first().innerText()).replace(/^[+−]/, "");
  await expect(grafico.getByRole("heading")).toContainText(ganas);

  // Con toda la historia, arranca en cero el día de la primera compra, y esa fecha está escrita al pie.
  await rango.getByRole("radio", { name: "Máx" }).click();
  await linea.focus();
  await page.keyboard.press("Home");
  await expect(grafico.getByRole("heading")).toHaveText(/^El \d+.+ empezaste$/);
  await expect(grafico.getByText(/^Con US\$.+ Desde ahí se cuenta\.$/)).toBeVisible();
});

test("Cartera: Cómo te fue compara con la inflación y muestra cuánto rindió cada mes", async ({ page }) => {
  await page.goto("/cartera");
  await page.getByRole("radiogroup", { name: "Qué ver" }).getByRole("radio", { name: "Cómo te fue" }).click();
  await expect(page.getByRole("heading", { name: "¿Le ganaste a la inflación?" })).toBeVisible();
  await expect(page.locator("svg[aria-label^='Rendimiento de cada mes']")).toBeVisible();
  await expect(page.getByText("Rendimiento de cada mes, en pesos")).toBeVisible();
  await expect(page.getByText(/\d+ de \d+ meses? en positivo/)).toBeVisible();
  await page.getByLabel("Descontar la inflación").check();
  await expect(page.getByText("Rendimiento de cada mes, descontada la inflación")).toBeVisible();
  // Cambia con la unidad.
  await page.getByRole("radiogroup", { name: "Unidad" }).getByRole("radio", { name: "Dólares" }).click();
  await expect(page.getByText("Rendimiento de cada mes, en dólares MEP")).toBeVisible();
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
