import { describe, expect, it } from "vitest";
import { textoEstado } from "@/components/ui/estado-dato";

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
