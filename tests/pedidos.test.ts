import { describe, expect, it } from "vitest";
import { armarMailPedido, codigoDePedido } from "@/lib/contacto/pedidos";
import { pedidoSchema } from "@/lib/contacto/reglas";
import { TRAMITES } from "@/lib/contacto/tramites";

const ANA = { tramite: "baja", email: "ana@prueba.test" } as const;

describe("arrepentimiento y baja", () => {
  it("se llaman como pide la Disposición 954/2025", () => {
    expect(Object.values(TRAMITES).map((t) => t.boton.toUpperCase())).toEqual(["BOTÓN DE ARREPENTIMIENTO", "BOTÓN DE BAJA DE SERVICIO"]);
  });

  it("alcanza con el mail: no pide nombre, motivo ni cuenta", () => {
    expect(pedidoSchema.safeParse(ANA).success).toBe(true);
    expect(pedidoSchema.safeParse({ ...ANA, email: "ana@" }).success).toBe(false);
    expect(pedidoSchema.safeParse({ ...ANA, tramite: "otro" }).success).toBe(false);
  });

  it("el código es el mismo si se toca dos veces en el día, y otro para otra persona, trámite o día", () => {
    const codigo = codigoDePedido(ANA, "2027-01-04");
    expect(codigo).toMatch(/^BAJA-0104-[2-9A-HJKMNP-Z]{6}$/);
    expect(codigoDePedido({ ...ANA, email: "ANA@prueba.test" }, "2027-01-04")).toBe(codigo);
    const otros = [codigoDePedido({ ...ANA, email: "eva@prueba.test" }, "2027-01-04"), codigoDePedido({ ...ANA, tramite: "arrepentimiento" }, "2027-01-04"), codigoDePedido(ANA, "2027-01-05")];
    expect(new Set([codigo, ...otros]).size).toBe(4);
    expect(otros[1]).toMatch(/^ARR-/);
  });

  it("el mail dice qué hacer y en cuánto tiempo; solo el arrepentimiento devuelve la plata", () => {
    const baja = armarMailPedido(ANA, "BAJA-0104-ABCDEF");
    expect(baja.asunto).toBe("Botón de baja de servicio · BAJA-0104-ABCDEF");
    expect(baja.texto).toContain("Mail: ana@prueba.test");
    expect(baja.texto).toContain("antes de 24 horas");
    expect(baja.texto).not.toContain("devolvele");
    expect(armarMailPedido({ ...ANA, tramite: "arrepentimiento" }, "ARR-1").texto).toContain("devolvele el pago entero");
  });
});
