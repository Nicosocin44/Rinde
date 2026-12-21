/**
 * Pide un JSON y, si la fuente tarda o falla, prueba otra vez. GitHub corre los guardados pocas veces por día: el
 * 17/12/2026 BYMA tardó más de 20 segundos en contestar y esa corrida se perdió entera.
 *
 * Los errores del pedido (4xx) no se reintentan: la respuesta no va a cambiar. Sin dependencias: Node 20+.
 */
export async function pedirJson(url, { intentos = 3, espera = 5_000, limite = 20_000, ...opciones } = {}) {
  for (let intento = 1; ; intento++) {
    let definitivo = false;
    try {
      const r = await fetch(url, { ...opciones, headers: { accept: "application/json", ...opciones.headers }, signal: AbortSignal.timeout(limite) });
      if (r.ok) return await r.json();
      definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw new Error(`${new URL(url).pathname} respondió ${r.status}`);
    } catch (e) {
      if (definitivo || intento >= intentos) throw e;
      console.warn(`Intento ${intento} de ${intentos}: ${e.message}`);
      await new Promise((listo) => setTimeout(listo, espera * intento));
    }
  }
}
