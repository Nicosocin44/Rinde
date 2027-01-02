import { beforeEach, describe, expect, it, vi } from "vitest";
import { revisarSalud } from "@/lib/salud";

const bien = async () => {};
const mal = async () => {
  throw new Error("respondió 503");
};
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));

describe("salud del sitio", () => {
  it("todo anda", async () => {
    expect(await revisarSalud({ base: bien, fuentes: { dolarapi: bien, data912: bien } })).toEqual({ ok: true, base: true, fuentes: { dolarapi: true, data912: true } });
  });

  it("dice cuál falla, y las demás no se ven afectadas", async () => {
    expect(await revisarSalud({ base: bien, fuentes: { dolarapi: bien, data912: mal } })).toEqual({ ok: false, base: true, fuentes: { dolarapi: true, data912: false } });
    expect((await revisarSalud({ base: mal, fuentes: { dolarapi: bien } })).ok).toBe(false);
  });

  it("un tropiezo suelto no es una caída", async () => {
    const tropieza = vi.fn(bien).mockRejectedValueOnce(new Error("no respondió a tiempo"));
    expect((await revisarSalud({ base: bien, fuentes: { dolarapi: tropieza } })).ok).toBe(true);
    expect(tropieza).toHaveBeenCalledTimes(2);
  });
});
