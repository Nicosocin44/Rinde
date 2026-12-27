import { beforeEach, describe, expect, it, vi } from "vitest";
import { vaciarRespaldo } from "@/lib/data/cache";
import { cargarCripto } from "@/lib/data/servicios/mercados";

const segundos = (haceMin: number) => Math.floor(Date.now() / 1000) - haceMin * 60;
const responder = (haceMin: number, vacio = false) =>
  vi.stubGlobal("fetch", async (url: string | URL) => {
    if (!String(url).includes("criptoya.com")) return new Response("", { status: 503 });
    const precio = (x: number) => ({ ask: x, totalAsk: x, bid: x * 0.99, totalBid: x * 0.99, time: segundos(haceMin) });
    return Response.json(vacio ? {} : { buenbit: precio(1000), lemoncash: precio(1005), ripio: precio(1010) });
  });

describe("cripto con la fuente rota", () => {
  beforeEach(() => vaciarRespaldo());

  it("con precios de ahora está en vivo, con la hora del precio", async () => {
    responder(3);
    const r = await cargarCripto();
    expect(r.ok && r.status).toBe("live");
    expect(r.ok && Date.now() - Date.parse(r.asOf)).toBeGreaterThan(2 * 60_000);
  });
  it("con precios de hace una hora no dice que está en vivo", async () => {
    responder(60);
    const r = await cargarCripto();
    expect(r.ok && r.status).toBe("delayed");
  });
  it.each([["precios de hace días", 5000, false], ["una respuesta vacía", 0, true]])("con %s es una falla, no un precio vacío", async (_, haceMin, vacio) => {
    responder(haceMin, vacio);
    expect((await cargarCripto()).ok).toBe(false);
  });
  it("si antes hubo un precio bueno, muestra ese, marcado como viejo y con su hora", async () => {
    responder(3);
    const antes = await cargarCripto();
    responder(5000);
    const r = await cargarCripto();
    expect(r.ok && r.status).toBe("stale");
    expect(r.ok && antes.ok && r.asOf === antes.asOf).toBe(true);
  });
});
