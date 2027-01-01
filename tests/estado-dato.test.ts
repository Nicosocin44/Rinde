import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { textoEstado } from "@/components/ui/estado-dato";

// La fecha lleva el año solo si no es el actual: se fija el día para que la prueba valga cualquier año.
beforeAll(() => void vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00-03:00"), toFake: ["Date"] }));
afterAll(() => void vi.useRealTimers());

describe("estado del dato, en palabras", () => {
  const cierre = "2026-12-30T20:00:00.000Z";

  it("el cierre dice de qué día es", () => {
    expect(textoEstado("close", cierre)).toMatch(/^Cierre del 30\sdic$/);
  });

  it("en el Inicio va sin el día: Google lo mostraba, ya viejo, al lado del sitio", () => {
    expect(textoEstado("close", cierre, true)).toBe("Último cierre");
  });

  it("un dato desactualizado dice de cuándo es, también en el Inicio", () => {
    expect(textoEstado("stale", cierre, true)).toMatch(/^Desactualizado: último dato del 30\sdic/);
  });
});
