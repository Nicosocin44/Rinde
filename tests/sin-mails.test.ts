import { describe, expect, it } from "vitest";
import { ErrorDeEnvio } from "@/lib/informe/envio";
import { sinMails } from "@/lib/sin-mails";

describe("los registros no guardan mails", () => {
  it("tapa cada dirección y deja el resto del mensaje", () => {
    expect(sinMails('{"message":"Invalid to: ana.perez+rinde@prueba.test, otra@prueba.test"}')).toBe('{"message":"Invalid to: [mail], [mail]"}');
    expect(sinMails("respondió 503")).toBe("respondió 503");
  });

  it("también en el error de envío", () => {
    expect(new ErrorDeEnvio(422, "The email <ana@prueba.test> is not valid").message).toBe("Resend respondió 422: The email <[mail]> is not valid");
  });
});
