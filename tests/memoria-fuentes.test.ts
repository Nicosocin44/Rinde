import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { conRespaldo, vaciarRespaldo } from "@/lib/data/cache";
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

/** Lo ya armado (`conRespaldo`): con mucha gente a la vez, la cuenta se hace una vez cada 10 segundos y no una por visita. */
describe("lo ya armado se comparte unos segundos", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-28T13:00:00Z") });
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vaciarRespaldo();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vaciarRespaldo();
  });
  const dato = (n: number) => ({ data: n, asOf: "2026-12-28T13:00:00Z", status: "live" as const });

  it("mil visitas a la vez arman una sola vez, aunque la fuente tarde", async () => {
    const cargar = vi.fn(() => new Promise<ReturnType<typeof dato>>((ok) => setTimeout(() => ok(dato(7)), 20_000)));
    const visitas = Promise.all(Array.from({ length: 1000 }, () => conRespaldo("bonos", [], cargar)));
    await vi.advanceTimersByTimeAsync(15_000);
    const tarde = conRespaldo("bonos", [], cargar);
    await vi.advanceTimersByTimeAsync(5_000);
    expect((await visitas).every((r) => r.ok && r.data === 7)).toBe(true);
    expect(await tarde).toMatchObject({ ok: true, data: 7 });
    expect(cargar).toHaveBeenCalledTimes(1);
  });

  it("a los 10 segundos se arma de nuevo", async () => {
    const cargar = vi.fn(async () => dato(1));
    await conRespaldo("pesos", [], cargar);
    vi.advanceTimersByTime(9_000);
    await conRespaldo("pesos", [], cargar);
    expect(cargar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1_001);
    await conRespaldo("pesos", [], cargar);
    expect(cargar).toHaveBeenCalledTimes(2);
  });

  it("con la fuente caída no la llama cada visita, y cuando vuelve se nota a los 10 segundos", async () => {
    const cargar = vi.fn().mockResolvedValueOnce(dato(1)).mockRejectedValueOnce(new Error("respondió 503")).mockResolvedValue(dato(2));
    await conRespaldo("cripto", [], cargar);
    vi.advanceTimersByTime(10_001);
    for (let i = 0; i < 50; i++) expect(await conRespaldo("cripto", [], cargar)).toMatchObject({ ok: true, data: 1, status: "stale" });
    expect(cargar).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(10_001);
    expect(await conRespaldo("cripto", [], cargar)).toMatchObject({ ok: true, data: 2, status: "live" });
  });

  it("al compilar no recuerda: Next tiene que ver cada fuente", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    const cargar = vi.fn(async () => dato(1));
    await conRespaldo("macro", [], cargar);
    await conRespaldo("macro", [], cargar);
    expect(cargar).toHaveBeenCalledTimes(2);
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
