import { describe, expect, it } from "vitest";
import { limpiarVisita } from "@/lib/visitas";

const visita = (url: string) => limpiarVisita({ type: "pageview", url });

describe("Visitas: qué se manda a Vercel Web Analytics", () => {
  it("la página tal cual, cuando no tiene nada más", () => {
    expect(visita("https://www.donderinde.com.ar/activo/GGAL")).toEqual({ type: "pageview", url: "https://www.donderinde.com.ar/activo/GGAL" });
    expect(visita("https://www.donderinde.com.ar/")?.url).toBe("https://www.donderinde.com.ar/");
  });

  it("sin lo que va después de ? o #", () => {
    expect(visita("https://www.donderinde.com.ar/mercados/comparar?t=GGAL&t=YPFD")?.url).toBe("https://www.donderinde.com.ar/mercados/comparar");
    expect(visita("https://www.donderinde.com.ar/cartera?cargar=1#movimientos")?.url).toBe("https://www.donderinde.com.ar/cartera");
  });

  it("las páginas internas (/sistema) no se cuentan", () => {
    expect(visita("https://www.donderinde.com.ar/sistema")).toBeNull();
    expect(visita("https://www.donderinde.com.ar/sistema/instagram")).toBeNull();
    expect(visita("https://www.donderinde.com.ar/sistemas-de-pago")).not.toBeNull();
  });

  it("los eventos propios pasan por la misma limpieza", () => {
    expect(limpiarVisita({ type: "event", url: "https://www.donderinde.com.ar/pesos?monto=1000000" })).toEqual({ type: "event", url: "https://www.donderinde.com.ar/pesos" });
  });
});
