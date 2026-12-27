import { expect, test } from "@playwright/test";
import { sql, idDe, ingresar, mailNuevo } from "./ayudas";

test("si no llegan los precios, la cartera lo dice y no muestra un total", async ({ page }) => {
  const email = mailNuevo("sin-precios");
  await page.goto("/cartera");
  await ingresar(page, email);
  const id = await idDe(email);
  await sql(`insert into public.cartera_activos (user_id, id, datos) values ('${id}', 'efectivo_usd:ahorro', '{"id":"efectivo_usd:ahorro","tipo":"efectivo_usd","nombre":"Dólares guardados","moneda":"USD"}')`);
  await sql(`insert into public.cartera_movimientos (user_id, id, activo_id, datos) values ('${id}', 'm1', 'efectivo_usd:ahorro', '{"id":"m1","activoId":"efectivo_usd:ahorro","fecha":"2026-11-02","tipo":"deposito","cantidad":"1000","precio":"1"}')`);

  await page.route("**/api/cartera/precios**", (r) => r.fulfill({ status: 502, json: { error: "No pudimos traer los precios." } }));
  await page.reload();
  await expect(page.getByText("No pudimos traer los precios para valuar tu cartera.")).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(/\$ ?0(?![\d.,])|NaN|\$ ?1\.000(?![\d.])/);

  // Vuelven los precios: se ve el total en pesos, y 1.000 dólares nunca son 1.000 pesos.
  await page.unroute("**/api/cartera/precios**");
  await page.reload();
  await expect(page.getByText("Dólares guardados").first()).toBeVisible();
  await expect(page.getByRole("main")).toContainText(/\$ ?1\.\d{3}\.\d{3}/);
});
