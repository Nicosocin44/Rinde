import { expect, test } from "@playwright/test";
import { codigoDe, estado, mailNuevo, vigilar } from "./ayudas";

test("desde cualquier página se llega a los términos, la privacidad, las fuentes y el contacto", async ({ page }) => {
  await page.goto("/mercados");
  const pie = page.locator("footer");
  for (const [nombre, ancla] of [["Términos", "terminos"], ["Privacidad", "privacidad"], ["Aviso de afiliados", "afiliados"]] as const) {
    await expect(pie.getByRole("link", { name: nombre, exact: true })).toHaveAttribute("href", `/legal#${ancla}`);
  }
  await expect(pie.getByText("no es un asesor financiero")).toBeVisible();
  await pie.getByRole("link", { name: "Privacidad", exact: true }).click();
  await page.waitForURL("**/legal#privacidad");
  for (const id of ["terminos", "asesoramiento", "datos", "pro", "afiliados", "privacidad"]) await expect(page.locator(`section#${id}`), id).toHaveCount(1);
  // El texto de la Resolución AAIP 14/2018 va palabra por palabra.
  await expect(page.locator("#privacidad")).toContainText(
    "AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales",
  );
  // Lo que es para nosotros no se muestra.
  await expect(page.locator("main")).not.toContainText(/PRODUCTO\.md|null|undefined/);
});

for (const [tramite, boton, enviar, prefijo] of [
  ["arrepentimiento", "Botón de arrepentimiento", "Arrepentirme de la compra", "ARR"],
  ["baja", "Botón de baja de servicio", "Dar de baja Rinde Pro", "BAJA"],
] as const) {
  test(`${boton}: sin cuenta, da el código en el momento y avisa por mail`, async ({ page }) => {
    const errores = vigilar(page);
    const email = mailNuevo(tramite);
    await page.goto("/");
    await page.locator("footer").getByRole("button", { name: boton }).click();
    const panel = page.getByRole("dialog", { name: boton });
    await panel.getByRole("button", { name: enviar }).click();
    await expect(panel.getByRole("alert")).toHaveText("Revisá el mail: parece que tiene un error.");
    await panel.getByLabel("El mail con el que te suscribiste").fill(email);
    await panel.getByRole("button", { name: enviar }).click();
    const recibido = panel.getByTestId("tramite-recibido");
    await expect(recibido).toContainText(email);
    const codigo = (await recibido.innerText()).match(new RegExp(`${prefijo}-\\d{4}-\\w{6}`))?.[0];
    expect(codigo).toBeTruthy();
    const mails = ((await estado()).mails as { subject: string; reply_to: string }[]).filter((m) => m.reply_to === email);
    expect(mails.map((m) => m.subject)).toEqual([`${boton} · ${codigo}`]);
    expect(errores).toEqual([]);
  });
}

test("antes de crear la cuenta dice qué se acepta, con los enlaces a mano", async ({ page }) => {
  const email = mailNuevo("acepta");
  await page.goto("/dolar");
  await page.getByTestId("menu-entrar").click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("link", { name: "Términos" })).toHaveAttribute("href", "/legal#terminos");
  await expect(panel.getByRole("link", { name: "Política de privacidad" })).toHaveAttribute("href", "/legal#privacidad");
  await panel.getByRole("textbox", { name: "Tu mail" }).fill(email);
  await panel.getByRole("button", { name: "Mandarme el código" }).click();
  await expect(page.getByTestId("codigo")).toBeVisible();
  expect(await codigoDe(email)).toMatch(/^\d{6,10}$/);
});
