import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const track = vi.hoisted(() => vi.fn());
vi.mock("@vercel/analytics", () => ({ track }));
import { contarHito, contarRegistro, contarVuelta } from "@/lib/hitos";

let guardado: Map<string, string>;
beforeEach(() => {
  track.mockClear();
  guardado = new Map();
  vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

describe("los eventos que se cuentan", () => {
  it("cada hito, una sola vez por navegador y sin ningún dato", () => {
    contarHito("Primera meta");
    contarHito("Primera meta");
    contarHito("Primer aporte");
    expect(track.mock.calls).toEqual([["Primera meta"], ["Primer aporte"]]);
  });

  it("volvió: recién a los siete días de la primera visita, y una vez", () => {
    contarVuelta(new Date("2027-01-04T12:00:00Z"));
    contarVuelta(new Date("2027-01-10T23:00:00Z"));
    expect(track).not.toHaveBeenCalled();
    contarVuelta(new Date("2027-01-11T12:00:00Z"));
    contarVuelta(new Date("2027-01-20T12:00:00Z"));
    expect(track.mock.calls).toEqual([["Volvió a la semana"]]);
  });

  it("registro: solo si el mail se confirmó en este ingreso, y nunca manda quién es", () => {
    const u = { id: "x", email: "ana@prueba.test", email_confirmed_at: "2027-01-04T12:00:00.100Z", last_sign_in_at: "2027-01-04T12:00:00.140Z" };
    contarRegistro(u, "google");
    contarRegistro({ ...u, last_sign_in_at: "2027-01-09T12:00:00Z" }, "mail");
    contarRegistro({ ...u, last_sign_in_at: "2027-01-04T12:00:20Z" }, "mail"); // salió y volvió a entrar enseguida
    contarRegistro({}, "mail");
    contarRegistro(null, "mail");
    expect(track.mock.calls).toEqual([["Registro", { con: "google" }]]);
  });

  it("si el navegador no deja guardar, no rompe ni cuenta de más", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("sin lugar"); } });
    contarVuelta();
    contarHito("Primera meta");
    expect(track).not.toHaveBeenCalled();
    guardado.set("rinde:hitos", "{roto");
  });
});
