import { describe, expect, it } from "vitest";
import { dentroDeOtraApp, direccionDeGoogle, huella, leerVuelta, type Ida } from "@/lib/cuenta/google";

const ida: Ida = { estado: "abc", nonce: "n", volver: "/cartera", origen: "cartera", vence: 1_000 };

describe("continuar con Google", () => {
  it("le pide a Google solo el mail y que vuelva a Rinde, no a Supabase", async () => {
    const u = new URL(direccionDeGoogle({ id: "id-1", origen: "https://www.donderinde.com.ar", estado: "abc", huellaNonce: "h" }));
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      client_id: "id-1",
      redirect_uri: "https://www.donderinde.com.ar/ingresar/google",
      response_type: "id_token",
      scope: "openid email",
      state: "abc",
      nonce: "h",
    });
  });

  it("la huella es SHA-256 en hexadecimal, como la compara Supabase", async () => {
    // Valor conocido: sha256("abc").
    expect(await huella("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("acepta la vuelta solo si responde a la ida de este navegador", () => {
    expect(leerVuelta("#state=abc&id_token=xyz", ida, 500)).toEqual({ tipo: "listo", comprobante: "xyz", ida });
    expect(leerVuelta("#state=OTRO&id_token=xyz", ida, 500)).toEqual({ tipo: "error" });
    expect(leerVuelta("#id_token=xyz", ida, 500)).toEqual({ tipo: "error" });
    expect(leerVuelta("#state=abc&id_token=xyz", null, 500)).toEqual({ tipo: "error" });
    expect(leerVuelta("#state=abc&id_token=xyz", ida, 1_001)).toEqual({ tipo: "error" });
    expect(leerVuelta("", ida, 500)).toEqual({ tipo: "error" });
  });

  it("distingue a quien canceló de un error", () => {
    expect(leerVuelta("#error=access_denied&state=abc", ida, 500)).toEqual({ tipo: "cancelo", ida });
    expect(leerVuelta("#error=server_error&state=abc", ida, 500)).toEqual({ tipo: "error" });
    expect(leerVuelta("#error=access_denied&state=OTRO", ida, 500)).toEqual({ tipo: "error" });
  });

  it("no se ofrece adentro de otra app, donde Google no deja ingresar", () => {
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
    const android = "Mozilla/5.0 (Linux; Android 16; Pixel 9";
    expect(dentroDeOtraApp(`${iphone} Mobile/15E148 Instagram 350.0.0.0`)).toBe(true);
    expect(dentroDeOtraApp(`${iphone} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]`)).toBe(true);
    expect(dentroDeOtraApp(`${android}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36`)).toBe(true);
    expect(dentroDeOtraApp(`${iphone} Mobile/15E148`)).toBe(true);
    // Los navegadores de siempre, y Rinde instalado en el iPhone (que tampoco dice "Safari").
    expect(dentroDeOtraApp(`${iphone} Version/19.0 Mobile/15E148 Safari/604.1`)).toBe(false);
    expect(dentroDeOtraApp(`${iphone} Mobile/15E148`, true)).toBe(false);
    expect(dentroDeOtraApp(`${android}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36`)).toBe(false);
    expect(dentroDeOtraApp("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36")).toBe(false);
    expect(dentroDeOtraApp("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15")).toBe(false);
  });
});
