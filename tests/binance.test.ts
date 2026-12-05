import { describe, expect, it } from "vitest";
import { finesDeTramos, unirTramos } from "@/lib/data/adapters/binance";

const DIA = 86_400_000;

/** Historia de BTC y ETH desde 2017: Binance da hasta 1000 velas por pedido, así que se pide en tramos. */
describe("Binance: historia completa en tramos de 1000 días", () => {
  const ahora = Date.UTC(2026, 10, 29, 15, 30);
  const hoy = Date.UTC(2026, 10, 29);

  it("el primer tramo llega hasta hoy y el más viejo alcanza agosto de 2017", () => {
    const fines = finesDeTramos(ahora);
    expect(fines[0]).toBeNull();
    expect(fines).toHaveLength(4);
    const masViejo = fines.at(-1)!;
    // Ese pedido trae las 1000 velas que terminan ahí: la primera abre 999 días antes.
    expect(masViejo - 999 * DIA).toBeLessThan(Date.UTC(2017, 7, 17));
  });

  it("cada tramo se pisa unos días con el siguiente (sin huecos) y termina justo antes de una medianoche UTC", () => {
    const fines = finesDeTramos(ahora);
    for (let i = 1; i < fines.length; i++) {
      const inicioDelMasNuevo = (fines[i - 1] ?? hoy) - 999 * DIA;
      expect(fines[i]!).toBeGreaterThan(inicioDelMasNuevo);
      expect((fines[i]! + 1) % DIA).toBe(0);
    }
  });

  it("durante todo el día pide lo mismo (la caché sirve)", () => {
    expect(finesDeTramos(Date.UTC(2026, 10, 29, 0, 0, 1))).toEqual(finesDeTramos(Date.UTC(2026, 10, 29, 23, 59)));
  });

  it("une los tramos en orden, sin días repetidos", () => {
    const v = (fecha: string, cierre: number) => ({ fecha, cierre });
    const nuevo = [v("2026-11-27", 3), v("2026-11-28", 4)];
    const viejo = [v("2026-11-26", 2), v("2026-11-27", 99)];
    expect(unirTramos([nuevo, viejo])).toEqual([v("2026-11-26", 2), v("2026-11-27", 3), v("2026-11-28", 4)]);
  });

  it("si falla un tramo, corta ahí: sin agujeros en el medio", () => {
    const v = (fecha: string) => ({ fecha });
    expect(unirTramos([[v("2026-11-28")], null, [v("2020-01-01")]])).toEqual([v("2026-11-28")]);
  });
});
