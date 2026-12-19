import { expect, test } from "@playwright/test";

test("Contacto: el pie abre el formulario y la consulta sale sin dejar la página", async ({ page }) => {
  // No se manda un mail de verdad: se intercepta el pedido y se mira qué lleva.
  const pedido: { cuerpo?: Record<string, unknown> } = {};
  await page.route("**/api/contacto", async (route) => {
    pedido.cuerpo = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });

  await page.goto("/dolar");
  await page.locator("footer").getByTestId("abrir-contacto").click();
  const panel = page.getByRole("dialog", { name: "Contacto" });
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/\/dolar$/);

  // Sin datos, avisa qué falta y no envía nada.
  await panel.getByRole("button", { name: "Enviar" }).click();
  await expect(panel.getByRole("alert")).toHaveText("Escribí tu nombre.");
  expect(pedido.cuerpo).toBeUndefined();

  await panel.getByText("Un dato está mal").click();
  await panel.getByLabel("Tu nombre").fill("Ana Pérez");
  // Al corregir, el aviso se va.
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await panel.getByLabel("Tu mail").fill("ana@mail.com");
  await panel.getByLabel("Tu consulta").fill("El MEP de la portada no coincide con el de esta página.");
  await panel.getByRole("button", { name: "Enviar" }).click();

  await expect(panel.getByTestId("contacto-enviada")).toContainText("Te respondemos a ana@mail.com");
  expect(pedido.cuerpo).toMatchObject({ motivo: "error", nombre: "Ana Pérez", email: "ana@mail.com", pagina: "/dolar" });
  expect(pedido.cuerpo?.sitio).toBeUndefined();
});

test("Contacto: si el envío falla, lo dice y lo escrito queda", async ({ page }) => {
  await page.route("**/api/contacto", (route) =>
    route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "Mandaste varias consultas seguidas. Probá de nuevo en un rato." }) }),
  );
  await page.goto("/legal");
  await page.locator("footer").getByTestId("abrir-contacto").click();
  const panel = page.getByRole("dialog", { name: "Contacto" });
  await panel.getByLabel("Tu nombre").fill("Ana");
  await panel.getByLabel("Tu mail").fill("ana@mail.com");
  await panel.getByLabel("Tu consulta").fill("Una consulta cualquiera.");
  await panel.getByRole("button", { name: "Enviar" }).click();
  await expect(panel.getByRole("alert")).toHaveText("Mandaste varias consultas seguidas. Probá de nuevo en un rato.");
  await expect(panel.getByLabel("Tu consulta")).toHaveValue("Una consulta cualquiera.");
});
