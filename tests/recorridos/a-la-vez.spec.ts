import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { codigoDe, darPro, estado, idDe, mailNuevo, sql } from "./ayudas";

/**
 * Muchas cosas en el mismo momento: preguntas a Rindecito, canjes, altas y las tareas programadas llamadas dos veces.
 * No abren el navegador: hablan con la API como lo hace el sitio.
 */
const BASE = "http://127.0.0.1:54321";
const CRON = { authorization: "Bearer cron-de-prueba-1234" };

async function sesionDe(email: string): Promise<{ authorization: string; apikey: string; "content-type": string }> {
  const cabeceras = { apikey: "publica-de-prueba", "content-type": "application/json" };
  await fetch(`${BASE}/auth/v1/otp`, { method: "POST", headers: cabeceras, body: JSON.stringify({ email }) });
  const r = await fetch(`${BASE}/auth/v1/verify`, { method: "POST", headers: cabeceras, body: JSON.stringify({ email, token: await codigoDe(email), type: "email" }) });
  return { ...cabeceras, authorization: `Bearer ${((await r.json()) as { access_token: string }).access_token}` };
}
const contar = (codigos: number[]) => Object.fromEntries([...new Set(codigos)].sort().map((c) => [c, codigos.filter((x) => x === c).length]));
const preguntar = async (baseURL: string, sesion: Record<string, string>, texto = "¿A cuánto está el MEP?") => {
  const r = await fetch(`${baseURL}/api/rindecito`, { method: "POST", headers: sesion, body: JSON.stringify({ mensajes: [{ rol: "usuario", texto }] }) });
  return { codigo: r.status, texto: await r.text() };
};

test("30 preguntas a la vez de la misma cuenta: contesta 10 y ni una más", async ({ baseURL }) => {
  const email = mailNuevo("apurada");
  const sesion = await sesionDe(email);
  await darPro(email);
  const r = await Promise.all(Array.from({ length: 30 }, () => preguntar(baseURL!, sesion)));
  expect(contar(r.map((x) => x.codigo))).toEqual({ 200: 10, 429: 20 });
  expect(r.filter((x) => x.codigo === 200).every((x) => x.texto.includes('"fin":true'))).toBe(true);
  expect(await sql(`select preguntas from public.rindecito_uso where user_id = '${await idDe(email)}'`)).toEqual([{ preguntas: 10 }]);
});

test("con Claude saturado avisa y no descuenta la pregunta", async ({ baseURL }) => {
  const email = mailNuevo("pico");
  const sesion = await sesionDe(email);
  await darPro(email);
  const r = await Promise.all(Array.from({ length: 5 }, () => preguntar(baseURL!, sesion, "SATURADO ¿a cuánto está el MEP?")));
  expect(r.every((x) => x.texto.includes("Probá en un minuto; esta pregunta no se descontó"))).toBe(true);
  expect(await sql(`select preguntas from public.rindecito_uso where user_id = '${await idDe(email)}'`)).toEqual([{ preguntas: 0 }]);
});

test("un código de un solo uso, canjeado por 10 cuentas a la vez, sirve una vez", async () => {
  const codigo = `UNO${Date.now()}`;
  await sql(`insert into public.codigos_promo (codigo, dias, usos_max) values ('${codigo}', 30, 1)`);
  const sesiones = await Promise.all(Array.from({ length: 10 }, () => sesionDe(mailNuevo("canje"))));
  const r = await Promise.all(sesiones.map((s) => fetch(`${BASE}/rest/v1/rpc/canjear_codigo`, { method: "POST", headers: s, body: JSON.stringify({ p_codigo: codigo }) }).then((x) => x.status)));
  expect(r.filter((x) => x === 200)).toHaveLength(1);
  expect(await sql(`select usos from public.codigos_promo where codigo = '${codigo}'`)).toEqual([{ usos: 1 }]);
});

test("la revisión de alertas llamada 5 veces a la vez manda un solo mail", async ({ baseURL }) => {
  const email = mailNuevo("alerta");
  await sesionDe(email);
  await darPro(email);
  // Una alerta que se cumple seguro: el MEP por encima de $ 1.
  const datos = JSON.stringify({ id: "a1", tipo: "precio", dolar: "mep", condicion: "mayor", valor: 1, activa: true, creada: new Date().toISOString() });
  await sql(`insert into public.alertas (user_id, id, activa, datos) values ('${await idDe(email)}', 'a1', true, '${datos}')`);
  const r = await Promise.all(Array.from({ length: 5 }, () => fetch(`${baseURL}/api/alertas/revisar`, { method: "POST", headers: CRON }).then((x) => x.status)));
  expect(r.every((x) => x === 200)).toBe(true);
  const mails = ((await estado()).mails as { to: string[] }[]).filter((m) => m.to.includes(email));
  expect(mails).toHaveLength(1);
});

test("el mismo movimiento guardado desde dos dispositivos a la vez queda una vez, y dos distintos quedan los dos", async () => {
  const email = mailNuevo("doble");
  const s = await sesionDe(email);
  const guardar = (id: string) => fetch(`${BASE}/rest/v1/cartera_movimientos`, { method: "POST", headers: { ...s, prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ id, activo_id: "cedear:AAPL", datos: { id } }) }).then((x) => x.status);
  const r = await Promise.all([guardar("m1"), guardar("m1"), guardar("m1"), guardar("m2")]);
  expect(r.every((x) => x < 300)).toBe(true);
  expect(await sql(`select id from public.cartera_movimientos where user_id = '${await idDe(email)}' order by id`)).toEqual([{ id: "m1" }, { id: "m2" }]);
});

test("150 personas piden precios de su cartera en el mismo segundo: contestan todas", async ({ baseURL }) => {
  const ids = ["cedear:AAPL", "accion:GGAL", "bono:AL30", "cripto:BTC"];
  const r = await Promise.all(Array.from({ length: 150 }, (_, i) => fetch(`${baseURL}/api/cartera/precios?ids=${ids.slice(0, 1 + (i % 4)).join(",")}`).then((x) => x.status)));
  expect(contar(r)).toEqual({ 200: 150 });
});

test("ninguna página queda fija: al rearmarse conservan su vencimiento", async ({ baseURL }) => {
  const clave = (JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8")) as { preview: { previewModeId: string } }).preview.previewModeId;
  for (const ruta of ["/", "/dolar", "/pesos/billeteras", "/cartera", "/alertas", "/aprender", "/legal", "/metodologia", "/mercados/brokers", "/calculadoras/tasas"]) {
    // Dos veces: la segunda encuentra los datos en la memoria del servidor.
    for (let i = 0; i < 2; i++) await (await fetch(baseURL + ruta, { headers: { "x-prerender-revalidate": clave } })).text();
    const guarda = (await fetch(baseURL + ruta)).headers.get("cache-control") ?? "";
    expect(Number(guarda.match(/s-maxage=(\d+)/)?.[1]), `${ruta}: ${guarda}`).toBeLessThanOrEqual(3600);
  }
});
