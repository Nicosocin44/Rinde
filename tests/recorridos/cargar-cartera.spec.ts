import { expect, test } from "@playwright/test";
import { darPro, ia, ingresar, mailNuevo, vigilar } from "./ayudas";

/** Lo que contesta la IA de una foto de la tenencia. Inventada: no es de nadie. */
const POSICION = { precio_promedio: "", precio_actual: "", valor_actual: "", ganancia: "", rendimiento_pct: "", duda: "", tipo_activo: "cedear", moneda: "ARS" };
const FOTO = {
  motivo: "",
  fecha_tenencia: "",
  posiciones: [
    { ...POSICION, activo: "Apple", ticker: "AAPL", cantidad: "10", valor_inicial: "185000" },
    { ...POSICION, activo: "Coca-Cola", ticker: "KO", cantidad: "4", valor_inicial: "90000" },
  ],
  movimientos: [],
};

/** Movimientos de un broker, con los títulos de Balanz: las dos compras de Apple que explican los 10 de la foto. */
const MOVIMIENTOS = [
  "Descripcion;Ticker;Tipo de Instrumento;Concertacion;Cantidad;Precio;Liquidacion;Moneda;Importe",
  "Boleto / 10000001 / COMPRA / 1 / AAPL / $;AAPL;Cedears;2026-03-10;6;17000;2026-03-11;Pesos;-102500",
  "Boleto / 10000002 / COMPRA / 1 / AAPL / $;AAPL;Cedears;2026-06-15;4;20000;2026-06-16;Pesos;-80400",
  "Recibo de Cobro / 30000001;;;2026-03-09;0;-1;2026-03-09;Pesos;200000",
].join("\n");

const foto = { name: "tenencia.png", mimeType: "image/png" };

test("una foto carga lo que tenés, y el archivo del broker trae cada compra con su día y su precio", async ({ page }) => {
  const errores = vigilar(page);
  const email = mailNuevo("carga");
  await page.goto("/cartera");
  await ingresar(page, email);
  await darPro(email);
  await page.reload();

  // Sin nada cargado, la pantalla ofrece los tres caminos.
  await expect(page.getByText("Todavía no cargaste nada.")).toBeVisible();
  await ia({ foto: FOTO });
  await page.getByTestId("cargar-foto").click();
  await expect(page.getByTestId("importar-fotos")).toBeVisible();
  const imagen = await page.screenshot({ clip: { x: 0, y: 0, width: 800, height: 600 } });
  await page.getByTestId("archivo-fotos").setInputFiles({ ...foto, buffer: imagen });

  // Se revisa antes de guardar, y la fecha se pregunta: no se supone.
  await expect(page.getByTestId("resumen-revision")).toContainText("2 activos");
  await expect(page.getByTestId("filas-importadas")).toContainText("Apple");
  await expect(page.getByTestId("confirmar-importar")).toHaveText("Decinos desde cuándo");
  await page.getByTestId("desde-cuando").getByRole("button", { name: "Hace 3 meses" }).click();
  await page.getByTestId("confirmar-importar").click();

  await expect(page.getByTestId("posiciones")).toContainText("Apple");
  await expect(page.getByTestId("posiciones")).toContainText("10 unidades");
  await expect(page.getByTestId("posiciones")).toContainText("Coca-Cola");

  // De la foto sale una sola compra, al precio promedio: lo dice y ofrece subir el archivo.
  await page.getByRole("radio", { name: "Movimientos" }).click();
  await expect(page.getByTestId("faltan-compras")).toContainText("AAPL y KO están cargados con el precio promedio");
  await page.getByTestId("faltan-compras").getByRole("button", { name: "Cargar cada compra" }).click();
  const [elegir] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("elegir-archivo").click()]);
  await elegir.setFiles({ name: "movimientos.csv", mimeType: "text/csv", buffer: Buffer.from(MOVIMIENTOS) });

  await expect(page.getByTestId("resumen-revision")).toContainText("2 movimientos");
  await expect(page.getByTestId("reemplazos")).toContainText("AAPL");
  // Lo que no se suma queda plegado, con el motivo a un toque.
  await expect(page.getByTestId("ver-afuera")).toContainText("1 fila no se suma");
  await page.getByTestId("confirmar-importar").click();

  // Cada compra con su día, su precio y lo que se pagó con la comisión; Apple no se cuenta dos veces.
  const lista = page.getByTestId("movimientos");
  await expect(lista).toContainText("6 a $ 17.000 c/u");
  await expect(lista).toContainText("$ 102.500");
  await expect(lista).toContainText("4 a $ 20.000 c/u");
  await expect(page.getByTestId("faltan-compras")).toContainText("KO está cargado con el precio promedio");

  // La de Coca-Cola sigue siendo de la foto: la fecha que puso se puede corregir, y de ahí arranca el gráfico.
  const fechaFoto = page.getByTestId("faltan-compras");
  await fechaFoto.getByRole("button", { name: "Cambiar la fecha" }).click();
  await fechaFoto.getByLabel("¿Cuándo fue tu primera compra?").fill("2026-02-10");
  await fechaFoto.getByRole("button", { name: "Guardar" }).click();
  await expect(fechaFoto).toContainText("de una sola vez, el 10 feb 2026");
  await page.getByRole("radio", { name: "Lo que tenés" }).click();
  await expect(page.getByTestId("posiciones")).toContainText("10 unidades");

  // El detalle de Apple: las dos compras. Borrar pide confirmar.
  await page.getByTestId("posiciones").getByRole("button", { name: /Apple/ }).click();
  const detalle = page.getByTestId("detalle-activo");
  await expect(detalle.getByTestId("movimiento")).toHaveCount(2);
  await expect(detalle).toContainText("10 mar 2026");
  await expect(detalle).toContainText("Pagaste $ 80.400");
  await detalle.getByRole("button", { name: "Borrar compra del 15 jun 2026" }).click();
  await detalle.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(detalle.getByTestId("movimiento")).toHaveCount(1);
  await expect(detalle).toContainText("6 unidades");
  expect(errores).toEqual([]);
});

test("sin Rinde Pro, la foto explica qué hace y lleva al archivo, que es gratis", async ({ page }) => {
  await page.goto("/cartera?cargar=foto");
  await expect(page.getByTestId("fotos-solo-pro")).toBeVisible();
  await page.getByRole("button", { name: "Subí el archivo de tu broker" }).click();
  await expect(page.getByTestId("elegir-archivo")).toBeVisible();
  await page.getByTestId("volver-a-elegir").click();
  await page.getByTestId("cargar-mano").click();
  await expect(page.getByTestId("form-movimiento")).toBeVisible();
});
