/**
 * Se carga con el sitio cuando corre con MEDIR=1 (ver levantar.mjs). Cada medio segundo anota cuánto procesador y memoria
 * usa el servidor, cuánto se atrasa (el event loop) y cuántos pedidos le hizo a cada fuente y a la base.
 *
 * Para ver en qué se va el procesador: crear el archivo grabado/perfilar y, a los 15 segundos, queda perfil.cpuprofile.
 */
import { appendFileSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { join } from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";

export const ARCHIVO = join(import.meta.dirname, "..", "entorno", "grabado", "carga.jsonl");

if (process.env.MEDIR && process.argv.some((a) => a === "start")) {
  writeFileSync(ARCHIVO, "");
  const atraso = monitorEventLoopDelay({ resolution: 10 });
  atraso.enable();
  let antes = process.cpuUsage();
  let t = performance.now();
  setInterval(() => {
    const cpu = process.cpuUsage(antes);
    const paso = performance.now() - t;
    antes = process.cpuUsage();
    t = performance.now();
    // La hora de verdad: el reloj del sitio de prueba puede estar corrido (modo.json).
    const linea = { t: Math.round(performance.timeOrigin + performance.now()), cpu: Math.round((cpu.user + cpu.system) / 10 / paso), mb: Math.round(process.memoryUsage.rss() / 1048576), atraso: Math.round(atraso.percentile(99) / 1e6), salidas: globalThis.__salidas ?? {} };
    atraso.reset();
    appendFileSync(ARCHIVO, `${JSON.stringify(linea)}\n`);
  }, 500).unref();

  const pedido = join(ARCHIVO, "..", "perfilar");
  setInterval(async () => {
    if (!existsSync(pedido)) return;
    rmSync(pedido);
    const s = new Session();
    s.connect();
    await s.post("Profiler.enable");
    await s.post("Profiler.start");
    await new Promise((ok) => setTimeout(ok, 15_000));
    const { profile } = await s.post("Profiler.stop");
    writeFileSync(join(ARCHIVO, "..", "perfil.cpuprofile"), JSON.stringify(profile));
    s.disconnect();
  }, 500).unref();
}
