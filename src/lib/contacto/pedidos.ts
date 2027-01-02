import { createHash } from "node:crypto";
import { escaparHtml, type Pedido } from "./reglas";
import { TRAMITES } from "./tramites";

const LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/**
 * El código del pedido, que la persona ve en el momento (la norma pide dárselo antes de 24 horas y por el mismo medio).
 * Sale del pedido y del día: si alguien toca dos veces, es el mismo código y el mismo mail.
 */
export function codigoDePedido({ tramite, email }: Pick<Pedido, "tramite" | "email">, dia: string): string {
  const huella = createHash("sha256").update(`${tramite}\n${email.toLowerCase()}\n${dia}`).digest();
  const final = Array.from(huella.subarray(0, 6), (b) => LETRAS[b % LETRAS.length]).join("");
  return `${TRAMITES[tramite].prefijo}-${dia.slice(5, 7)}${dia.slice(8, 10)}-${final}`;
}

/** El mail que le llega a Rinde, con lo que hay que hacer. "Responder" le contesta a quien lo pidió. */
export function armarMailPedido({ tramite, email }: Pick<Pedido, "tramite" | "email">, codigo: string): { asunto: string; texto: string; html: string } {
  const t = TRAMITES[tramite];
  const datos = [`Pedido: ${t.boton}`, `Código: ${codigo}`, `Mail: ${email}`];
  const pasos = [
    "Contestalo antes de 24 horas (Disposición 954/2025 de Defensa del Consumidor).",
    "1. Buscá la suscripción en Mercado Pago con ese mail.",
    ...t.pasos.map((p, i) => `${i + 2}. ${p}`),
    `${t.pasos.length + 2}. Respondé este mail para confirmarlo, con el código ${codigo}.`,
    "El mail lo escribió quien hizo el pedido. Si no aparece ninguna suscripción, preguntale con cuál la pagó.",
  ];
  const parrafo = (lineas: readonly string[], color: string) => `<p style="margin:0 0 16px;color:${color}">${lineas.map(escaparHtml).join("<br>")}</p>`;
  return {
    asunto: `${t.boton} · ${codigo}`,
    texto: [...datos, "", ...pasos].join("\n"),
    html: `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.5;color:#151515">${parrafo(datos, "#151515")}${parrafo(pasos, "#555")}</div>`,
  };
}
