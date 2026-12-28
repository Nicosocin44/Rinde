import { expect, test } from "@playwright/test";
import { idDe, ingresar, mailNuevo, mercadoPago, sql } from "./ayudas";

test("borrar la cuenta con Rinde Pro corta el cobro mensual en Mercado Pago", async ({ page }) => {
  const email = mailNuevo("pro");
  await page.goto("/cartera");
  await ingresar(page, email);
  const id = await idDe(email);
  // Se suscribe y paga (el pago lo da por hecho Mercado Pago de prueba).
  const token = await page.evaluate(() => (JSON.parse(localStorage.getItem("rinde-sesion")!) as { access_token: string }).access_token);
  const post = (ruta: string, data: unknown = {}) => page.request.post(ruta, { data, headers: { authorization: `Bearer ${token}` } });
  expect((await post("/api/pro/suscribirse", { email })).ok()).toBe(true);
  const suya = async () => (await mercadoPago()).suscripciones.find((s) => s.external_reference === id)!;
  await mercadoPago({ autorizar: (await suya()).id });
  expect((await post("/api/pro/confirmar")).ok()).toBe(true);
  expect(await sql(`select estado from public.suscripciones where user_id = '${id}'`)).toEqual([{ estado: "activa" }]);

  await page.getByTestId("abrir-borrar-cuenta").click();
  await page.getByTestId("confirmar-borrar-cuenta").click();
  await expect(page.getByTestId("cuenta-sin-sesion")).toBeVisible();
  expect(await sql(`select id from auth.users where id = '${id}'`)).toEqual([]);
  expect((await suya()).status).toBe("cancelled");
});
