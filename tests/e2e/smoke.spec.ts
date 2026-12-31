import { expect, test } from "@playwright/test";

const RUTAS = ["/", "/dolar", "/dolar/comprar", "/pesos", "/pesos/lecaps", "/calculadoras/interes-compuesto", "/mercados/bonos", "/mercados", "/mercados/opciones", "/mercados/opciones/tasas", "/mercados/opciones/estrategias", "/mercados/comparar?t=MELI,GGAL,SPY,BTC", "/mercados/brokers", "/noticias", "/metodologia", "/activo/AAPL", "/activo/GGAL", "/activo/AL30", "/activo/BTC", "/activo/USDT", "/calculadoras/que-hubiera-pasado", "/pesos/plazo-fijo"];

for (const ruta of RUTAS) {
  test(`smoke ${ruta}: carga sin errores y con las fuentes en el pie`, async ({ page }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
    const r = await page.goto(ruta);
    expect(r?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    // Las fuentes no se escriben en cada pantalla (18/11/2026): están en el pie, con link a la metodología.
    await expect(page.locator("footer").getByText(/Datos de/)).toBeVisible();
    await expect(page.locator("main").getByText(/^Fuente:/)).toHaveCount(0);
    // Nunca notación científica ni NaN en pantalla.
    const texto = await page.locator("main").innerText();
    expect(texto).not.toMatch(/NaN|Infinity|\de[+-]\d/);
    expect(errores.filter((e) => !/favicon|ResizeObserver/.test(e))).toEqual([]);
  });
}

test("el Inicio no le da a Google una fecha para mostrar en los resultados", async ({ request }) => {
  const html = (await (await request.get("/")).text()).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, "");
  expect(html).toContain("La foto de hoy.");
  expect(html).not.toMatch(/\d{1,2}\sde\s(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/i);
  expect(html).not.toMatch(/Cierre del \d/);
});

test("el Inicio le dice a Google que el sitio se llama Rinde", async ({ page }) => {
  await page.goto("/");
  const datos = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const sitio = datos.filter((d) => d["@type"] === "WebSite");
  expect(sitio).toHaveLength(1);
  expect(sitio[0]).toMatchObject({ "@context": "https://schema.org", name: "Rinde", alternateName: ["Dónde Rinde"] });
  // La dirección no va entre los nombres: Google la elegiría.
  expect(JSON.stringify(sitio[0].alternateName)).not.toContain("donderinde.com.ar");
  expect(await page.locator('meta[property="og:site_name"]').getAttribute("content")).toBe("Rinde");
});

test("404 con el marco del sitio", async ({ page }) => {
  const r = await page.goto("/esto-no-existe");
  expect(r?.status()).toBe(404);
  await expect(page.getByText("Esta página no rinde.")).toBeVisible();
});

/** El gráfico crece hasta emparejar la columna de datos (pedido de Benja, 30/12/2026: quedaba un hueco debajo). */
test("ficha de un CEDEAR: el gráfico termina a la par de los datos clave", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/activo/NVDA");
  const precio = page.getByRole("region", { name: "Precio" });
  await expect(precio.locator("canvas").first()).toBeVisible({ timeout: 20_000 });
  const abajo = async (l: import("@playwright/test").Locator) => {
    const c = await l.boundingBox();
    return c!.y + c!.height;
  };
  const datos = page.getByRole("region", { name: "Datos clave" });
  await expect.poll(async () => Math.abs((await abajo(precio.locator(":scope > *").last())) - (await abajo(datos.locator("dl"))))).toBeLessThanOrEqual(2);
  await expect(datos.getByText("Volumen en EE.UU.")).toHaveCount(0);
});
