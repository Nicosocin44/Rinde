import { expect, test } from "@playwright/test";

test.describe("flujos clave", () => {
  test("¿Dónde rinde más?: calcular con otro monto y plazo", async ({ page }) => {
    await page.goto("/");
    const widget = page.getByTestId("donde-rinde");
    await expect(widget).toBeVisible();
    const filas = widget.locator("ol > li");
    await expect(filas.first()).toBeVisible();
    const textoInicial = await widget.locator("p[aria-live]").innerText();

    const monto = page.locator("#monto-rinde");
    await monto.fill("5M");
    await monto.blur();
    await widget.getByRole("radio", { name: "90 días" }).click();
    await expect(widget.locator("p[aria-live]")).not.toHaveText(textoInicial);
    await expect(widget.locator("p[aria-live]")).toContainText("5.000.000");
    await expect(widget.locator("p[aria-live]")).toContainText("a 90 días");
    expect(await filas.count()).toBeGreaterThan(0);
    // Las que salen tardan 0,12 s en irse.
    await expect.poll(() => filas.count()).toBeLessThanOrEqual(5);

    // Solo liquidez: todas las opciones tienen que ser "al instante".
    await widget.getByRole("switch").click();
    await expect(filas.first()).toContainText(/al instante/i);

    // La cuenta a la vista.
    await widget.getByRole("button", { name: /De dónde sale/ }).click();
    await expect(page.getByText("Ganancia = monto × ((1 + TEA)^(días / 365) − 1)")).toBeVisible();
  });

  test("Calculadoras: de la portada a una, y cambiar los huecos de la frase", async ({ page }) => {
    await page.goto("/calculadoras");
    await page.getByRole("link", { name: /Conversor de tasas/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("TNA, TEA y TEM");
    const resultado = page.getByRole("region", { name: "Resultado" });
    await expect(resultado).toContainText("Es una TEA de");

    // 24 % de TNA cada 30 días es 26,83 % de TEA; todos los días, 27,12 %. "24.5" con punto es 24,5.
    await page.getByLabel("Cada cuánto paga, en días").fill("1");
    await expect(resultado).toContainText("24,00");
    await page.getByLabel("Tasa, en porcentaje").fill("24.5");
    await expect(resultado).toContainText("24,50");
    await page.getByLabel("Tipo de tasa").selectOption({ label: "TEA" });
    await expect(resultado).toContainText("Es una TNA de");

    await page.goto("/calculadoras/plazo-fijo");
    await page.getByLabel("Monto, en").fill("2M");
    await page.getByLabel("TNA, en porcentaje").fill("36,5");
    await expect(resultado).toContainText("60.000");
  });

  test("Dólar: cambiar USD/USDT en el ranking y reordenar", async ({ page }) => {
    await page.goto("/dolar/comprar");
    const ranking = page.getByTestId("ranking-dolar");
    await expect(ranking.locator("table tbody tr").first()).toBeVisible();
    await expect(ranking).toContainText(/USD 1\.000 te cuestan/);

    await ranking.getByRole("radio", { name: "USDT" }).click();
    await expect(page).toHaveURL(/activo=USDT/);
    await expect(ranking).toContainText(/USDT 1\.000 te cuestan/);

    // "Para vender": la primera fila es la que más paga.
    await ranking.getByRole("radio", { name: "Para vender" }).click();
    await expect(ranking).toContainText(/Te conviene vender en/);
    const precios = await ranking.locator("table tbody tr td:nth-child(4)").allInnerTexts();
    const numeros = precios.map((t) => Number(t.replace(/[^\d,]/g, "").replace(",", ".")));
    for (let i = 1; i < numeros.length; i++) expect(numeros[i - 1]!).toBeGreaterThanOrEqual(numeros[i]!);
  });

  test("Pro: con una copia vieja de Pro en el navegador, tocar Pro abre el cartel", async ({ page, request }) => {
    // Solo con el plan Pro pago encendido (credenciales de Mercado Pago en el entorno).
    test.skip(!(await (await request.get("/")).text()).includes("if(true){var p=null"), "Pro pago apagado en este entorno");
    await page.addInitScript(() => {
      localStorage.setItem("rinde:pro", JSON.stringify({ vence: null, verificado: Date.now() }));
      localStorage.setItem("rinde:modo-elegido", "pro");
    });
    await page.goto("/");
    const pro = page.getByRole("radiogroup", { name: "Nivel de detalle" }).getByRole("radio", { name: "Pro" });
    await expect(pro).toHaveAttribute("aria-checked", "true");
    // Ya en Pro, tocar Pro otra vez abre el cartel (antes no pasaba nada).
    await pro.click();
    await expect(page.getByTestId("cartel-pro")).toBeVisible();
  });

  test("Pro: de Simple a Pro con una copia que ya no vale, vuelve a Simple y abre el cartel", async ({ page, request }) => {
    test.skip(!(await (await request.get("/")).text()).includes("if(true){var p=null"), "Pro pago apagado en este entorno");
    await page.addInitScript(() => {
      localStorage.setItem("rinde:pro", JSON.stringify({ vence: null, verificado: Date.now() }));
      localStorage.setItem("rinde:modo-elegido", "simple");
    });
    await page.goto("/");
    const grupo = page.getByRole("radiogroup", { name: "Nivel de detalle" });
    await grupo.getByRole("radio", { name: "Pro" }).click();
    // Sin sesión no hay Pro: la confirmación con la base borra la copia, vuelve a Simple y muestra el cartel.
    await expect(page.getByTestId("cartel-pro")).toBeVisible();
    // (Con el cartel abierto, el resto de la página queda inerte: se mira el modo en el documento.)
    await expect(page.locator("html")).toHaveAttribute("data-modo", "simple");
  });

  test("Alertas: crear una alerta", async ({ page }) => {
    await page.goto("/alertas");
    await page.evaluate(() => indexedDB.deleteDatabase("rinde-alertas"));
    await page.reload();
    await page.getByTestId("nueva-alerta").click();
    const form = page.getByTestId("form-alerta");
    await expect(form).toBeVisible();
    await form.getByRole("button", { name: /Precio del dólar/ }).click();
    await form.getByTestId("crear-alerta").click();
    const lista = page.getByTestId("lista-alertas");
    await expect(lista).toContainText("Dólar MEP por encima de");
    await expect(lista).toContainText(/Se cumple ahora|Todavía no/);
  });

  test("Buscador: en el Inicio la ruedita mueve la lista del buscador, no la página de atrás", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2500); // el scroll suave se carga cuando el navegador queda libre
    await page.getByRole("button", { name: "Buscar" }).first().click();
    const lista = page.locator("#resultados-busqueda");
    await expect(lista).toBeVisible();
    const caja = (await lista.boundingBox())!;
    await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(600);
    expect(await lista.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test("¿qué hubiera pasado?: se puede elegir cualquier activo, no solo los que se ven al abrir", async ({ page }) => {
  await page.goto("/calculadoras/que-hubiera-pasado");
  const hueco = page.getByRole("button", { name: /Qué comprabas/ });
  const buscador = page.getByRole("combobox", { name: /Buscar: Qué comprabas/ });
  // La página puede estar todavía cargando: se insiste hasta que abra.
  await expect(async () => {
    await hueco.click();
    await expect(buscador).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  await buscador.fill("coca-cola");
  await page.getByRole("listbox", { name: "Qué comprabas" }).getByRole("option", { name: /KO/ }).first().click({ timeout: 20_000 });
  await expect(hueco).toHaveAccessibleName(/Coca-Cola/);
  await expect(page.getByText("Comprás KO en BYMA y lo vendés hoy")).toBeVisible({ timeout: 20_000 });
});

test("el buscador del sitio encuentra un CEDEAR que no está en nuestras listas, por su nombre", async ({ page }) => {
  await page.goto("/mercados");
  const campo = page.getByRole("textbox", { name: "Buscar", exact: true });
  await expect(async () => {
    await page.getByRole("button", { name: "Buscar" }).first().click();
    await expect(campo).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  await campo.fill("airbnb");
  await expect(page.locator("#resultados-busqueda").getByRole("option").first()).toContainText("ABNB", { timeout: 20_000 });
});

test("comparar: encuentra cualquier CEDEAR y pone primero el que empieza así", async ({ page }) => {
  await page.goto("/mercados/comparar");
  const campo = page.getByRole("combobox", { name: "Buscar un activo para comparar" });
  await expect(async () => {
    await campo.fill("");
    await campo.fill("airbnb");
    await expect(page.locator("#opciones-comparar").getByRole("option").first()).toContainText("ABNB", { timeout: 3_000 });
  }).toPass({ timeout: 25_000 });
});
