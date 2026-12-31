import { expect, test, type Page } from "@playwright/test";
import { comprobanteDeGoogle, darPro, idDe, ingresar, mailNuevo, sql, vigilar } from "./ayudas";

/** Una página de Google de prueba: elegir la cuenta o cancelar. Revisa lo que le pedimos y vuelve como vuelve Google. */
async function googleFalso(page: Page, email: string, cambiar: (vuelta: URLSearchParams) => void = () => {}) {
  await page.context().route("https://accounts.google.com/**", async (ruta) => {
    const p = new URL(ruta.request().url()).searchParams;
    expect(p.get("redirect_uri")).toBe("http://localhost:3100/ingresar/google");
    expect(p.get("scope")).toBe("openid email");
    const vuelta = new URLSearchParams({ state: p.get("state")!, id_token: await comprobanteDeGoogle({ email, id: p.get("client_id")!, nonce: p.get("nonce")! }) });
    cambiar(vuelta);
    const cancelar = new URLSearchParams({ state: p.get("state")!, error: "access_denied" });
    await ruta.fulfill({ contentType: "text/html", body: `<a href="${p.get("redirect_uri")}#${vuelta}">${email}</a> <a href="${p.get("redirect_uri")}#${cancelar}">Cancelar</a>` });
  });
}

async function continuarConGoogle(page: Page, elegir: string) {
  await page.getByTestId("boton-google").click();
  await page.getByRole("link", { name: elegir }).click();
}
const conSesion = (page: Page) => page.evaluate(() => localStorage.getItem("rinde-sesion") !== null);

test("crea la cuenta con Google desde el menú y vuelve a la página donde estaba", async ({ page }) => {
  const errores = vigilar(page);
  const email = mailNuevo("google");
  await googleFalso(page, email);
  await page.goto("/calculadoras/tasas?x=1");
  await page.getByTestId("menu-entrar").click();
  await continuarConGoogle(page, email);
  await expect(page.getByTestId("panel-tu-cuenta")).toContainText(email);
  expect(page.url()).toBe("http://localhost:3100/calculadoras/tasas?x=1");
  expect(await sql(`select id from auth.users where email = '${email}'`)).toHaveLength(1);
  // La anotación de la ida se borra: la misma vuelta no sirve dos veces.
  expect(await page.evaluate(() => localStorage.getItem("rinde:google"))).toBeNull();
  await page.reload();
  await expect(page.getByTestId("menu-tu-cuenta")).toBeVisible();
  expect(errores).toEqual([]);
});

test("quien ya entraba con el código encuentra la misma cuenta, y lo cargado sin cuenta se suma", async ({ page, browser }) => {
  const email = mailNuevo("ambas");
  const otro = await (await browser.newContext({ baseURL: "http://localhost:3100", locale: "es-AR" })).newPage();
  await otro.goto("/cartera");
  await ingresar(otro, email);
  await otro.context().close();
  const id = await idDe(email);

  await googleFalso(page, email);
  await page.goto("/cartera?cargar=1");
  await page.getByTestId("form-movimiento").getByLabel(/^Precio por unidad/).fill("20000");
  await page.getByTestId("guardar-movimiento").click();
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  await page.getByTestId("abrir-cuenta").click();
  await continuarConGoogle(page, email);
  await expect(page.getByTestId("cuenta-con-sesion")).toContainText(email);
  await expect(page.getByTestId("posiciones")).toContainText("AAPL");
  expect(await idDe(email)).toBe(id);
  await expect.poll(async () => (await sql<{ n: number }>(`select count(*)::int as n from public.cartera_movimientos where user_id = '${id}'`))[0]!.n).toBe(1);
});

test("iba a pagar Pro: vuelve al cartel, y si ya lo tenía pasa a modo Pro", async ({ page }) => {
  const email = mailNuevo("google-pro");
  await googleFalso(page, email);
  await page.goto("/pesos/billeteras");
  await page.getByRole("radiogroup", { name: "Nivel de detalle" }).getByRole("radio", { name: "Pro" }).click();
  await page.getByTestId("elegir-pagar").click();
  await continuarConGoogle(page, email);
  await expect(page.getByTestId("pagar-pro").getByRole("textbox")).toHaveValue(email);

  await darPro(email);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Tu cuenta" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.getByTestId("menu-entrar").click();
  await continuarConGoogle(page, email);
  await expect(page.locator("html")).toHaveAttribute("data-modo", "pro");
});

test("si cancela en Google vuelve a donde estaba, sin ingresar", async ({ page }) => {
  await googleFalso(page, mailNuevo("cancela"));
  await page.goto("/cartera");
  await page.getByTestId("abrir-cuenta").click();
  await continuarConGoogle(page, "Cancelar");
  await expect(page.getByText("No terminaste de ingresar con Google")).toBeVisible();
  await expect(page.getByTestId("cuenta-sin-sesion")).toBeVisible();
  expect(page.url()).toBe("http://localhost:3100/cartera");
  expect(await conSesion(page)).toBe(false);
});

test("una vuelta que no pidió este navegador, o el comprobante de otro ingreso, no abre ninguna sesión", async ({ page }) => {
  const email = mailNuevo("ajena");
  const fallo = page.getByTestId("google-fallo");
  // Un link armado por otra persona, para meter a alguien en una cuenta que no es la suya.
  const ajeno = await comprobanteDeGoogle({ email, id: "google-de-prueba.apps.googleusercontent.com", nonce: "x" });
  await page.goto(`/ingresar/google#state=x&id_token=${ajeno}`);
  await expect(fallo).toBeVisible();
  expect(page.url()).toBe("http://localhost:3100/ingresar/google");
  expect(await conSesion(page)).toBe(false);

  // Un comprobante de otro ingreso (otro nonce), aunque responda a esta ida.
  await googleFalso(page, email, (v) => v.set("id_token", ajeno));
  await page.goto("/cartera");
  await page.getByTestId("abrir-cuenta").click();
  await continuarConGoogle(page, email);
  await expect(fallo).toBeVisible();
  expect(await conSesion(page)).toBe(false);

  // Desde ahí se puede probar de nuevo, con Google o con el mail.
  await page.getByRole("button", { name: "Volver a probar" }).click();
  await expect(page.getByTestId("boton-google")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Tu mail" })).toBeVisible();
});

test("adentro de Instagram no se ofrece Google, que ahí no funciona; el mail sí", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: "http://localhost:3100", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0" })).newPage();
  await page.goto("/cartera");
  await page.getByTestId("abrir-cuenta").click();
  await expect(page.getByRole("textbox", { name: "Tu mail" })).toBeVisible();
  await expect(page.getByTestId("boton-google")).toHaveCount(0);
  await page.context().close();
});
