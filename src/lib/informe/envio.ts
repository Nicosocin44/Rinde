import { sinMails } from "@/lib/sin-mails";

/**
 * Envío de mails con Resend (API REST, https://resend.com/docs/api-reference/emails/send-email). La clave va en
 * RESEND_API_KEY. El remitente, en MAIL_REMITENTE (por defecto, info@ del dominio, que ya está verificado en Resend).
 *
 * Cada envío lleva una clave de idempotencia: si un reintento manda el mismo informe al mismo usuario dentro de las
 * 24 horas, Resend no lo vuelve a mandar.
 */

const API = "https://api.resend.com/emails";
const REMITENTE = "Rinde <info@donderinde.com.ar>";
const RESPONDER_A = "info@donderinde.com.ar";

export type Adjunto = { nombre: string; contenido: Buffer };

export type Envio = {
  para: string;
  asunto: string;
  html: string;
  texto: string;
  adjuntos?: Adjunto[];
  /** Link de baja de un clic (cabecera List-Unsubscribe, que muestran Gmail y Apple Mail). */
  baja?: { url: string; post: string };
  idempotencia?: string;
  /** A quién va la respuesta. Por defecto, a Rinde; en el formulario de contacto, a quien escribió. */
  responderA?: string;
};

export class ErrorDeEnvio extends Error {
  constructor(
    readonly estado: number,
    detalle: string,
  ) {
    super(`Resend respondió ${estado}: ${sinMails(detalle)}`);
  }
}

export const envioConfigurado = () => Boolean(process.env.RESEND_API_KEY);

const ESPERAS = [1000, 2500, 5000];

/** Manda un mail. Devuelve el id de Resend. Reintenta si Resend pide esperar (429) o falla de su lado (5xx). */
export async function enviarMail(e: Envio): Promise<string> {
  const clave = process.env.RESEND_API_KEY;
  if (!clave) throw new Error("Falta RESEND_API_KEY");
  const cuerpo = JSON.stringify({
    from: process.env.MAIL_REMITENTE || REMITENTE,
    to: [e.para],
    reply_to: e.responderA ?? RESPONDER_A,
    subject: e.asunto,
    html: e.html,
    text: e.texto,
    attachments: e.adjuntos?.map((a) => ({ filename: a.nombre, content: a.contenido.toString("base64") })),
    headers: e.baja ? { "List-Unsubscribe": `<${e.baja.post}>, <mailto:${RESPONDER_A}?subject=baja>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
  });
  for (let intento = 0; ; intento++) {
    const res = await fetch(API, {
      method: "POST",
      headers: { authorization: `Bearer ${clave}`, "content-type": "application/json", ...(e.idempotencia ? { "idempotency-key": e.idempotencia } : {}) },
      body: cuerpo,
      signal: AbortSignal.timeout(30_000),
    });
    const texto = await res.text();
    if (res.ok) return (JSON.parse(texto) as { id: string }).id;
    const reintentable = res.status === 429 || res.status >= 500;
    if (!reintentable || intento >= ESPERAS.length) throw new ErrorDeEnvio(res.status, texto.slice(0, 300));
    const pide = Number(res.headers.get("retry-after"));
    await new Promise((r) => setTimeout(r, Number.isFinite(pide) && pide > 0 && pide <= 10 ? pide * 1000 : ESPERAS[intento]));
  }
}
