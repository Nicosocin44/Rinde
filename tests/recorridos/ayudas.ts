import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

const FALSO = "http://127.0.0.1:54321/__";

async function pedir<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  const r = await fetch(`${FALSO}${ruta}`, cuerpo === undefined ? undefined : { method: "POST", body: JSON.stringify(cuerpo) });
  if (!r.ok) throw new Error(`${ruta}: ${r.status} ${await r.text()}`);
  return r.json() as Promise<T>;
}

export const sql = <T = Record<string, unknown>>(consulta: string) => pedir<T[]>("/sql", { sql: consulta });
export const conf = (c: { duraSesion?: number; mailsPorHora?: number | null; demora?: number; base?: "bien" | "caida" }) => pedir("/conf", c);
export const comprobanteDeGoogle = async (c: { email: string; id: string; nonce: string }) => (await pedir<{ comprobante: string }>("/google", c)).comprobante;
/** Lo próximo que contesta Claude: un texto o una herramienta en el chat, o lo que lee en una foto de la cartera. */
export const ia = (...respuestas: ({ texto: string } | { herramienta: string; entrada: unknown } | { foto: unknown })[]) => pedir("/ia", respuestas);
export const mercadoPago = (c: { falla?: boolean; autorizar?: string } = {}) => pedir<{ suscripciones: { id: string; status: string; external_reference: string }[]; pedidos: string[] }>("/mp", c);
export const estado = () => pedir<{ mailsDeCodigo: string[]; mails: unknown[]; pedidosIA: { messages: unknown[]; system: unknown }[] }>("/estado");

type Falla = "caida" | "muda" | "basura" | "vacia" | "ceros" | "vieja";
/** Rompe fuentes por dominio ("*" = todas). `{}` las arregla. */
export const fuentes = (modo: Record<string, Falla>) => writeFileSync(join(__dirname, "..", "entorno", "grabado", "modo.json"), JSON.stringify(modo));

let n = 0;
export const mailNuevo = (nombre = "persona") => `${nombre}-${Date.now()}-${n++}@prueba.test`;

export const codigoDe = async (email: string) => (await pedir<{ codigo: string | null }>(`/codigo?email=${encodeURIComponent(email)}`)).codigo!;

/** Ingresa por la pantalla, como una persona: menú, mail, código. */
export async function ingresar(page: Page, email: string) {
  await page.getByTestId("menu-entrar").click();
  await page.getByRole("textbox", { name: "Tu mail" }).fill(email);
  await page.getByRole("button", { name: "Mandarme el código" }).click();
  await expect(page.getByTestId("codigo")).toBeVisible(); // recién ahí el mail ya salió
  await page.getByTestId("codigo").fill(await codigoDe(email));
  await page.getByRole("button", { name: "Ingresar", exact: true }).last().click();
  await expect(page.getByTestId("panel-tu-cuenta")).toContainText(email);
  await page.keyboard.press("Escape");
}

export const idDe = async (email: string) => (await sql<{ id: string }>(`select id from auth.users where email = '${email}'`))[0]!.id;

export async function darPro(email: string) {
  await sql(`insert into public.suscripciones (user_id, origen, estado, vence) values ('${await idDe(email)}', 'codigo', 'activa', now() + interval '30 days')`);
}

/** Todo lo que la página mostró como error propio: excepciones y errores de consola que no son de red. */
export function vigilar(page: Page) {
  const errores: string[] = [];
  // WebKit avisa como error lo que se estaba descargando cuando se pasa a otra página: son pedidos cancelados, no fallas.
  const cancelado = page.context().browser()?.browserType().name() === "webkit" ? /due to access control checks|ChunkLoadError/ : null;
  page.on("pageerror", (e) => !cancelado?.test(e.message) && errores.push(`excepción: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|_vercel/.test(m.text()) && errores.push(m.text()));
  return errores;
}
