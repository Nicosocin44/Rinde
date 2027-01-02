import { expect, test } from "@playwright/test";
import { darPro, ia, idDe, ingresar, mailNuevo, sql, vigilar } from "./ayudas";
import { metasGuardadas } from "./metas-guardadas";

const FRASE = "Quiero un viaje a Brasil en 8 meses, cuesta US$ 800 y ya junté US$ 200";

// Un solo test con la IA de prueba: la cola de respuestas es una para todo el servidor.
test("llega desde Google, entiende qué es, se registra y crea su primera meta con Rindecito", async ({ page }) => {
  const errores = vigilar(page);
  const email = mailNuevo("nueva");
  await page.goto("/", { referer: "https://www.google.com/" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/calculadoras/metas");

  // Sin cuenta: le dice que es de Pro y no pierde lo que escribió.
  // Lo que se escribe antes de que la página arranque se pierde (en WebKit tarda un poco más): prueba hasta que queda.
  await expect(async () => {
    await page.getByRole("textbox", { name: "Tu meta" }).fill(FRASE);
    await expect(page.getByRole("button", { name: "Contársela a Rindecito" })).toBeEnabled({ timeout: 500 });
  }).toPass();
  await page.getByRole("button", { name: "Contársela a Rindecito" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Rindecito es parte de Rinde Pro" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Tu meta" })).toHaveValue(FRASE);

  await ingresar(page, email);
  await darPro(email);
  await ia({ herramienta: "calcular_meta", entrada: { nombre: "viaje a Brasil", objetivo: 800, moneda: "USD", meses: 8, ahorrado: 200 } });
  await page.getByRole("button", { name: "Contársela a Rindecito" }).click();
  // La cifra la hace la página: (800 − 200) / 8 = 75, no la escribe la IA.
  const cuenta = page.locator("[data-rindecito-aca]");
  await expect(cuenta).toContainText(/75/);
  await cuenta.getByRole("button", { name: "Guardar meta" }).evaluate((b: HTMLButtonElement) => (b.click(), b.click()));
  await expect(page.getByRole("heading", { level: 1, name: "Viaje a Brasil" })).toBeVisible();
  await page.waitForTimeout(300);
  const metas = await metasGuardadas(page);
  expect(metas.map((m) => [m.nombre, m.objetivo, m.aportes.map((a) => a.monto)])).toEqual([["Viaje a Brasil", 800, [200]]]);
  expect(await sql(`select preguntas from public.rindecito_uso where user_id = '${await idDe(email)}'`)).toEqual([{ preguntas: 1 }]);
  expect(errores).toEqual([]);
});
