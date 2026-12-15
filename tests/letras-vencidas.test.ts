import { describe, expect, it } from "vitest";
import { LECAPS } from "@data/ar/lecaps";
import { fichasDelSitio } from "@/lib/fichas-del-sitio";
import { letraVencida, vencimientoDelTicker } from "@/lib/letras-vencidas";

const HOY = "2026-12-15";

describe("El vencimiento que dice el código de una letra", () => {
  it("coincide con la fecha de cada letra de nuestra tabla", () => {
    for (const l of LECAPS) expect(vencimientoDelTicker(l.ticker, HOY), l.ticker).toBe(l.vencimiento);
  });

  it("distingue mayo (Y), junio (J) y julio (L)", () => {
    expect(vencimientoDelTicker("T31Y7", HOY)).toBe("2027-05-31");
    expect(vencimientoDelTicker("T30J7", HOY)).toBe("2027-06-30");
    expect(vencimientoDelTicker("S16L7", HOY)).toBe("2027-07-16");
  });

  it("toma el año más cercano: el código trae un solo dígito", () => {
    expect(vencimientoDelTicker("S29G5", HOY)).toBe("2025-08-29");
    expect(vencimientoDelTicker("S31E0", HOY)).toBe("2030-01-31");
    expect(vencimientoDelTicker("S30N1", HOY)).toBe("2021-11-30");
    expect(vencimientoDelTicker("S31E0", "2029-12-01")).toBe("2030-01-31");
  });

  it("una fecha imposible o algo que no es una letra da null", () => {
    for (const t of ["S99E7", "S30F7", "S15X7", "S00E7", "GGAL", "AL30", "S30N26"]) expect(vencimientoDelTicker(t, HOY), t).toBeNull();
  });
});

describe("Las letras vencidas", () => {
  it("una de la tabla trae su fecha y lo que pagó", () => {
    expect(letraVencida("S30N6", HOY)).toEqual({ ticker: "S30N6", tipo: "LECAP", vencimiento: "2026-11-30", vf: 129.889, vfEstimado: true });
  });

  it("una que no está en la tabla trae solo lo que dice el código, sin inventar cuánto pagó", () => {
    expect(letraVencida("T15D6", HOY)).toEqual({ ticker: "T15D6", tipo: "BONCAP", vencimiento: "2026-12-15", vf: null, vfEstimado: true });
  });

  it("una vigente no es vencida, y el día del vencimiento sí: el mismo corte que el mapa del sitio", () => {
    for (const dia of ["2027-01-14", "2027-01-15", "2027-01-16"]) {
      const vencida = letraVencida("T15E7", dia) !== null;
      expect(vencida, dia).toBe(dia !== "2027-01-14");
      expect(fichasDelSitio(dia).includes("T15E7"), dia).toBe(!vencida);
    }
  });
});
