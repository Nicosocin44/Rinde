import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recordar, vaciarMemoria } from "@/lib/data/http";

/**
 * La memoria de lo ya traído y validado (`recordar` en lib/data/http.ts). En los tests está apagada (NODE_ENV=test);
 * acá se prende simulando producción.
 */
describe("memoria de las fuentes", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vaciarMemoria();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vaciarMemoria();
  });

  it("dentro del tiempo de caché no vuelve a traer, y pedidos simultáneos comparten una sola descarga", async () => {
    const cargar = vi.fn(async () => ({ mep: 1695 }));
    const t = 1_000_000;
    const [a, b] = await Promise.all([recordar("dolar", 60, cargar, t), recordar("dolar", 60, cargar, t)]);
    const c = await recordar("dolar", 60, cargar, t + 59_000);
    expect(cargar).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(c).toEqual({ mep: 1695 });
  });

  it("cuando vence, vuelve a traer", async () => {
    const cargar = vi.fn(async () => 1);
    await recordar("tasas", 60, cargar, 0);
    await recordar("tasas", 60, cargar, 60_001);
    expect(cargar).toHaveBeenCalledTimes(2);
  });

  it("un error no se guarda: el próximo pedido vuelve a intentar", async () => {
    const cargar = vi.fn().mockRejectedValueOnce(new Error("caída")).mockResolvedValueOnce("ok");
    await expect(recordar("bonos", 60, cargar, 0)).rejects.toThrow("caída");
    await expect(recordar("bonos", 60, cargar, 1)).resolves.toBe("ok");
    expect(cargar).toHaveBeenCalledTimes(2);
  });

  it("sin tiempo de caché (revalidate 0) no guarda nada", async () => {
    const cargar = vi.fn(async () => 1);
    await recordar("sec", 0, cargar, 0);
    await recordar("sec", 0, cargar, 0);
    expect(cargar).toHaveBeenCalledTimes(2);
  });

  it("claves distintas no se pisan", async () => {
    expect(await recordar("a", 60, async () => "A", 0)).toBe("A");
    expect(await recordar("b", 60, async () => "B", 0)).toBe("B");
  });
});

describe("cada cuánto se actualizan los precios en el navegador", () => {
  // Las horas en UTC: Argentina es UTC−3 y BYMA opera de 11 a 17.
  it("con el mercado abierto, cada 30 segundos; cerrado, cada 5 minutos; cripto, siempre 30", async () => {
    const { segundosHastaRefrescar } = await import("@/components/shell/refresco-en-vivo");
    const miercolesAbierto = new Date("2026-12-09T16:00:00Z"); // 13 h en Buenos Aires
    const miercolesNoche = new Date("2026-12-10T01:00:00Z"); // 22 h
    const domingo = new Date("2026-12-13T16:00:00Z");
    expect(segundosHastaRefrescar(30, 300, false, miercolesAbierto)).toBe(30);
    expect(segundosHastaRefrescar(30, 300, false, miercolesNoche)).toBe(300);
    expect(segundosHastaRefrescar(30, 300, false, domingo)).toBe(300);
    expect(segundosHastaRefrescar(30, 300, true, domingo)).toBe(30);
  });
});
