import { expect, test, type Page } from "@playwright/test";
import { codigoDe, idDe, ingresar, mailNuevo, sql, vigilar } from "./ayudas";

/** Abre el formulario con los datos de una compra. Con la cuenta vacía no hay precio sugerido: lo escribe la persona. */
const abrirCompra = async (page: Page) => {
  await page.goto("/cartera?cargar=1");
  await page.getByTestId("form-movimiento").getByLabel(/^Precio por unidad/).fill("20000");
};
const cargarAAPL = async (page: Page, clics: (b: ReturnType<Page["getByTestId"]>) => Promise<unknown> = (b) => b.click()) => {
  await abrirCompra(page);
  await clics(page.getByTestId("guardar-movimiento"));
};
const movimientosDe = async (id: string) => Number((await sql<{ n: number }>(`select count(*)::int as n from public.cartera_movimientos where user_id = '${id}'`))[0]!.n);

test("ingresa por primera vez, se equivoca de código, entra y su cartera aparece en otro dispositivo", async ({ page, browser }) => {
  const errores = vigilar(page);
  const email = mailNuevo("ana");
  await page.goto("/");
  await page.getByTestId("menu-entrar").click();
  await page.getByRole("textbox", { name: "Tu mail" }).fill(email);
  await page.getByRole("button", { name: "Mandarme el código" }).click();
  await page.getByTestId("codigo").fill("00000000");
  await page.getByRole("button", { name: "Ingresar", exact: true }).last().click();
  await expect(page.getByRole("alert").filter({ hasText: "El código no es correcto" })).toBeVisible();
  await page.getByTestId("codigo").fill(await codigoDe(email));
  await page.getByRole("button", { name: "Ingresar", exact: true }).last().click();
  await expect(page.getByTestId("panel-tu-cuenta")).toContainText(email);

  await cargarAAPL(page);
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  expect(await movimientosDe(await idDe(email))).toBe(1);

  const celu = await (await browser.newContext({ baseURL: "http://localhost:3100", locale: "es-AR" })).newPage();
  await celu.goto("/cartera");
  await ingresar(celu, email);
  await expect(celu.getByTestId("posiciones")).toContainText("AAPL");
  await celu.context().close();
  expect(errores).toEqual([]);
});

test("un código sirve una sola vez", async ({ page, request }) => {
  const email = mailNuevo("una-vez");
  await page.goto("/");
  await page.getByTestId("menu-entrar").click();
  await page.getByRole("textbox", { name: "Tu mail" }).fill(email);
  await page.getByRole("button", { name: "Mandarme el código" }).click();
  await expect(page.getByTestId("codigo")).toBeVisible();
  const token = await codigoDe(email);
  const verificar = () => request.post("http://127.0.0.1:54321/auth/v1/verify", { data: { email, token, type: "email" } });
  expect((await verificar()).status()).toBe(200);
  expect((await verificar()).status()).toBe(403);
});

test("lo cargado sin cuenta se suma al ingresar, y al cerrar sesión no queda a la vista", async ({ page }) => {
  const email = mailNuevo("beto");
  await cargarAAPL(page);
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  await ingresar(page, email);
  await expect.poll(async () => movimientosDe(await idDe(email))).toBe(1);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByTestId("cuenta-sin-sesion")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("rinde-sesion"))).toBeNull();
  await page.reload();
  await expect(page.getByTestId("cuenta-sin-sesion")).toBeVisible();
  await expect(page.getByText("Datos de ejemplo").first()).toBeVisible();
});

test("doble clic en Guardar movimiento lo carga una sola vez", async ({ page }) => {
  const email = mailNuevo("doble");
  await page.goto("/cartera");
  await ingresar(page, email);
  await cargarAAPL(page, (b) => b.dblclick());
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  await page.waitForTimeout(1500);
  expect(await movimientosDe(await idDe(email))).toBe(1);
});

test("sin conexión al guardar: avisa, no cierra el formulario y al volver se guarda", async ({ page, context }) => {
  const email = mailNuevo("corte");
  await page.goto("/cartera");
  await ingresar(page, email);
  await abrirCompra(page);
  await context.setOffline(true);
  await page.getByTestId("guardar-movimiento").click();
  await expect(page.getByTestId("form-movimiento").getByRole("alert")).toBeVisible();
  await context.setOffline(false);
  await page.getByTestId("guardar-movimiento").click();
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  expect(await movimientosDe(await idDe(email))).toBe(1);
});

test("la sesión vence en el medio: no se pierde lo escrito y pide ingresar de nuevo", async ({ page }) => {
  const email = mailNuevo("vencida");
  await page.goto("/cartera");
  await ingresar(page, email);
  await abrirCompra(page);
  // La cuenta se cerró desde otro lado: el permiso ya no vale ni se puede renovar.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("rinde-sesion")!) as Record<string, unknown>;
    localStorage.setItem("rinde-sesion", JSON.stringify({ ...s, access_token: "vencido.vencido.vencido", refresh_token: "vencido", expires_at: 1 }));
  });
  await page.getByTestId("guardar-movimiento").click();
  // Tiene que pasar una de dos: un aviso en el formulario, o la pantalla para ingresar. Nunca "Movimiento guardado".
  await expect(page.getByTestId("form-movimiento").getByRole("alert").or(page.getByTestId("cuenta-sin-sesion")).first()).toBeVisible();
  await expect(page.getByText("Movimiento guardado")).toHaveCount(0);
  expect(await movimientosDe(await idDe(email))).toBe(0);
});

test("borra la cuenta: se va todo lo suyo y puede volver a empezar con el mismo mail", async ({ page }) => {
  const email = mailNuevo("chau");
  await page.goto("/cartera");
  await ingresar(page, email);
  await cargarAAPL(page);
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  const id = await idDe(email);
  await page.getByTestId("abrir-borrar-cuenta").click();
  await page.getByTestId("confirmar-borrar-cuenta").click();
  await expect(page.getByTestId("cuenta-sin-sesion")).toBeVisible();
  expect(await movimientosDe(id)).toBe(0);
  expect(await sql(`select id from auth.users where id = '${id}'`)).toEqual([]);
  await ingresar(page, email);
  expect(await idDe(email)).not.toBe(id);
});
