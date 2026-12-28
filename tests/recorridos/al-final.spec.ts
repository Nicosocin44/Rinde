import { expect, test } from "@playwright/test";
import { conf, idDe, ingresar, mailNuevo, mercadoPago, sql } from "./ayudas";

// Cambian algo que ven todos los demás (el tope de mails, Mercado Pago): van solos, después del resto.
test.describe.configure({ mode: "serial" });
test.afterEach(async () => {
  await conf({ mailsPorHora: null });
  await mercadoPago({ falla: false });
});

test("con el tope de mails alcanzado, a quien pide el primero no le echa la culpa", async ({ page }) => {
  await conf({ mailsPorHora: 0 });
  await page.goto("/");
  await page.getByTestId("menu-entrar").click();
  await page.getByRole("textbox", { name: "Tu mail" }).fill(mailNuevo("tope"));
  await page.getByRole("button", { name: "Mandarme el código" }).click();
  const aviso = page.getByRole("dialog").getByRole("alert");
  await expect(aviso).toBeVisible();
  await expect(aviso).not.toContainText("Pediste varios códigos seguidos");
});

test("con Mercado Pago caído no borra la cuenta de alguien con Pro", async ({ page }) => {
  const email = mailNuevo("mp-caido");
  await page.goto("/cartera");
  await ingresar(page, email);
  const id = await idDe(email);
  await sql(`insert into public.suscripciones (user_id, origen, estado, vence, mp_preapproval_id) values ('${id}', 'mercadopago', 'activa', now() + interval '20 days', 'mp-${id}')`);
  await mercadoPago({ falla: true });
  await page.getByTestId("abrir-borrar-cuenta").click();
  await page.getByTestId("confirmar-borrar-cuenta").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("No pudimos borrar tu cuenta", { timeout: 15_000 });
  expect(await sql(`select id from auth.users where id = '${id}'`)).toHaveLength(1);
});
