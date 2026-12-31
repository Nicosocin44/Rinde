/**
 * Levanta Rinde en la compu, compilado como en producción, con la base de prueba y sin salir a internet.
 *
 *   node tests/entorno/levantar.mjs grabar     una vez por día: compila y guarda lo que contestan hoy las fuentes
 *   node tests/entorno/levantar.mjs compilar   compila contra lo grabado
 *   node tests/entorno/levantar.mjs            sirve en http://localhost:3100 (lo usa playwright.recorridos.config.ts)
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { CLAVE_PUBLICA_FALSA, CLAVE_SECRETA_FALSA, ID_GOOGLE_FALSO, levantarFalso, PUERTO_FALSO } from "./supabase-falso.mjs";

const RAIZ = join(import.meta.dirname, "..", "..");
const GRABADO = join(import.meta.dirname, "grabado");
export const PUERTO = Number(process.env.PUERTO ?? 3100);
const next = join(RAIZ, "node_modules", "next", "dist", "bin", "next");

const cargarAntes = (archivo) => `--import ${pathToFileURL(join(import.meta.dirname, archivo)).href}`;
const entorno = (fuentes) => ({
  ...process.env,
  // Con MEDIR=1 anota cuánto trabaja el servidor (pruebas de carga).
  NODE_OPTIONS: [cargarAntes("fuentes-falsas.mjs"), ...(process.env.MEDIR ? [cargarAntes("../carga/medir.mjs")] : [])].join(" "),
  RINDE_FUENTES: fuentes,
  // Si algún código modificara un dato que comparten varias visitas, falla enseguida.
  RINDE_CONGELAR: process.env.MEDIR ? "" : "1",
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SITE_URL: `http://localhost:${PUERTO}`,
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${PUERTO_FALSO}`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: CLAVE_PUBLICA_FALSA,
  SUPABASE_SECRET_KEY: CLAVE_SECRETA_FALSA,
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: ID_GOOGLE_FALSO,
  NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY: "prueba",
  MERCADOPAGO_ACCESS_TOKEN: "prueba",
  MERCADOPAGO_WEBHOOK_SECRET: "prueba",
  ANTHROPIC_API_KEY: "prueba",
  RESEND_API_KEY: "prueba",
  CRON_SECRET: "cron-de-prueba-1234",
  ADMIN_EMAILS: "equipo@prueba.test",
});

const correr = (args, fuentes) => spawn(process.execPath, [next, ...args], { cwd: RAIZ, env: entorno(fuentes), stdio: "inherit" });
const terminar = (p) => new Promise((ok, no) => p.on("exit", (c) => (c === 0 ? ok() : no(new Error(`terminó con ${c}`)))));

export const rutas = () => readFileSync(join(import.meta.dirname, "rutas.txt"), "utf8").split("\n").map((r) => r.trim()).filter((r) => r && !r.startsWith("#")).map((r) => r.replace("AAAA-MM", new Date().toISOString().slice(0, 7)));

export async function esperar(url) {
  for (let i = 0; i < 120; i++) {
    if (await fetch(url).then((r) => r.status < 500, () => false)) return;
    await new Promise((ok) => setTimeout(ok, 500));
  }
  throw new Error(`no respondió ${url}`);
}

const compilar = async (fuentes) => {
  // La caché de datos de una compilación anterior taparía lo grabado.
  rmSync(join(RAIZ, ".next", "cache", "fetch-cache"), { recursive: true, force: true });
  await terminar(correr(["build"], fuentes));
};

/** Sirve lo compilado contra lo grabado. Devuelve cómo apagarlo. */
export async function servir() {
  if (!existsSync(GRABADO)) throw new Error("Falta grabar las fuentes: node tests/entorno/levantar.mjs grabar");
  rmSync(join(GRABADO, "modo.json"), { force: true });
  const falso = await levantarFalso();
  const sitio = correr(["start", "-H", "localhost", "-p", String(PUERTO)], "reproducir");
  const cerrar = async () => {
    sitio.kill();
    await falso.cerrar();
  };
  process.on("exit", () => sitio.kill());
  return { sitio, cerrar };
}

async function grabar() {
  const falso = await levantarFalso();
  rmSync(GRABADO, { recursive: true, force: true });
  await compilar("grabar");
  const sitio = correr(["start", "-H", "localhost", "-p", String(PUERTO)], "grabar");
  await esperar(`http://localhost:${PUERTO}/api/buscar`);
  // Lo que no se arma al compilar: una visita a cada pantalla y a cada ruta abierta de la API.
  for (const r of rutas()) console.log((await fetch(`http://localhost:${PUERTO}${r}`)).status, r);
  sitio.kill();
  await falso.cerrar();
}

if (process.argv[1] === import.meta.filename) {
  const orden = process.argv[2];
  if (orden === "compilar") await compilar("reproducir");
  else if (orden === "grabar") await grabar();
  else {
    const { sitio } = await servir();
    for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => process.exit(0));
    await new Promise((ok) => sitio.on("exit", ok));
  }
  process.exit(0);
}
