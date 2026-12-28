import { describe, expect, it } from "vitest";
import { claveDeConexion, Limitador } from "@/lib/contacto/reglas";
import { normalizarTicker } from "@/lib/data/servicios/activo";
import { pedazos } from "@/lib/rindecito/formato";
import config from "../next.config";

describe("encabezados de seguridad", () => {
  it("van en todas las páginas, y nadie puede meter Rinde adentro de otra", async () => {
    const todas = (await config.headers!()).find((h) => h.source === "/:ruta*")!;
    const valor = (k: string) => todas.headers.find((h) => h.key === k)?.value;
    expect(valor("X-Frame-Options")).toBe("DENY");
    expect(valor("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(valor("X-Content-Type-Options")).toBe("nosniff");
    expect(valor("Strict-Transport-Security")).toMatch(/max-age=\d{7,}/);
  });
});

describe("el límite del formulario de contacto", () => {
  it("cuenta la casa, no cada dirección IPv6", () => {
    const l = new Limitador(5, 1000);
    const envios = Array.from({ length: 60 }, (_, i) => l.permitir(claveDeConexion(`2800:810:1:1::${i.toString(16)}`), 0));
    expect(envios.filter(Boolean)).toHaveLength(5);
    expect(l.permitir(claveDeConexion("2800:810:1:2::1"), 0)).toBe(true);
  });
  it("lee todas las formas de escribir una dirección", () => {
    expect(claveDeConexion("181.10.0.7")).toBe("181.10.0.7");
    expect(claveDeConexion("::ffff:181.10.0.7")).toBe("181.10.0.7");
    expect(claveDeConexion("2800:0810:0001:0001:aaaa:bbbb:cccc:dddd")).toBe("2800:810:1:1");
    expect(claveDeConexion("2800:810::5")).toBe("2800:810:0:0");
    expect(claveDeConexion("::1")).toBe("0:0:0:0");
    expect(claveDeConexion("sin-ip")).toBe("sin-ip");
  });
});

describe("lo que alguien escribe a mano", () => {
  it("un ticker imposible no existe, y no rompe la página", () => {
    expect(normalizarTicker("brk.b")).toBe("BRK.B");
    for (const t of ["%zz", "%", "%E0%A4%A", "../x", "<script>", "", "A".repeat(11)]) expect(normalizarTicker(t), t).toBeNull();
  });
  it("Rindecito no puede poner un link afuera del sitio ni código", () => {
    for (const t of ["[tocá acá](javascript:alert(1))", "<a href='https://malo.test'>x</a>", "https://malo.test/pesos", "//malo.test", "/admin/x"])
      expect(pedazos(t).filter((p) => p.tipo === "ruta"), t).toEqual([]);
  });
});
