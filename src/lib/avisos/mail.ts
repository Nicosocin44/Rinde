import { site } from "@/config/site";
import { sitioPublico, type Mail } from "@/lib/informe/mail";
import { esc } from "@/lib/informe/plantilla";
import type { Idea } from "@/lib/insights/reglas";

/**
 * El mail de los avisos de la cartera (Rinde Pro): cada idea con su cuenta, igual que en Mi cartera. Mismo diseño que
 * los otros mails (tablas y estilos en línea).
 *
 * El asunto y la vista previa no llevan montos: se leen en la pantalla bloqueada del celular.
 */

const DISPLAY = "font-family:'Bricolage Grotesque',Helvetica,Arial,sans-serif;";

const ASUNTO: Partial<Record<Idea["regla"], string>> = {
  vencido: "Algo de tu cartera ya venció",
  liquidez: "Tenés plata que podría rendir más",
  sin_reinvertir: "Tenés cobros sin reinvertir",
};

export function asuntoAvisos(ideas: readonly Idea[]): string {
  const primera = ideas[0]!;
  // El título de un vencimiento no lleva montos: "Tu plazo fijo vence el jueves".
  const asunto = primera.regla === "vencimiento" ? primera.titulo : (ASUNTO[primera.regla] ?? "Novedades de tu cartera");
  return ideas.length === 1 ? asunto : `${asunto} y ${ideas.length === 2 ? "otro aviso" : `${ideas.length - 1} avisos más`}`;
}

export function mailAvisos(ideas: readonly Idea[], urlBaja: string): Mail {
  const sitio = sitioPublico();
  const asunto = asuntoAvisos(ideas);
  const filas = ideas
    .map(
      (i, n) => `<tr><td class="pad" style="padding:${n === 0 ? 8 : 24}px 32px 0;">
    <div style="${DISPLAY}font-weight:800;font-size:${n === 0 ? 24 : 20}px;line-height:1.18;letter-spacing:-0.5px;">${esc(i.titulo)}</div>
    <div style="font-size:15px;line-height:1.5;color:#4d4c48;padding-top:6px;">${esc(i.cuenta)}</div>
    ${i.enlace ? `<div style="font-size:14px;padding-top:8px;"><a href="${sitio}${esc(i.enlace.href)}" style="color:#1766c2;text-decoration:none;">${esc(i.enlace.etiqueta)} →</a></div>` : ""}
  </td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rinde · Tu cartera</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  body { margin: 0; padding: 0; background: #f4f3ef; }
  @media (max-width: 620px) {
    .contenedor { width: 100% !important; }
    .pad { padding-left: 20px !important; padding-right: 20px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f4f3ef;">
<div style="display:none;max-height:0;overflow:hidden;">La cuenta, con las tasas de hoy.${"&#8199;&#847;".repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3ef;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" class="contenedor" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:'Instrument Sans',Helvetica,Arial,sans-serif;color:#111110;">
  <tr><td class="pad" style="padding:28px 32px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="${DISPLAY}font-weight:800;font-size:26px;letter-spacing:-1.4px;line-height:1;">rinde<span style="color:#ffc93c;font-size:15px;vertical-align:baseline;">●</span></td>
      <td align="right" style="font-size:12px;color:#66655f;">Tu cartera · Pro</td>
    </tr></table>
  </td></tr>
  ${filas}
  <tr><td class="pad" style="padding:26px 32px 0;">
    <a href="${sitio}/cartera" style="display:inline-block;background:#111110;color:#ffffff;font-weight:600;font-size:14px;text-decoration:none;padding:11px 20px;border-radius:999px;">Ver mi cartera</a>
  </td></tr>
  <tr><td class="pad" style="padding:16px 32px 0;font-size:13px;line-height:1.5;color:#66655f;">Sale de lo que cargaste en Mi cartera. Si algo cambió, actualizalo y la cuenta se corrige.</td></tr>
  <tr><td class="pad" style="padding:20px 32px 28px;font-size:12px;line-height:1.55;color:#66655f;">
    Te llega porque tenés Rinde Pro. <a href="${esc(urlBaja)}" style="color:#66655f;">Dejar de recibir avisos de mi cartera</a> · ${site.contacto}
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const texto = [
    "Rinde · Tu cartera",
    "",
    ...ideas.flatMap((i) => [i.titulo, i.cuenta, ...(i.enlace ? [`${i.enlace.etiqueta}: ${sitio}${i.enlace.href}`] : []), ""]),
    `Ver mi cartera: ${sitio}/cartera`,
    "Sale de lo que cargaste en Mi cartera. Si algo cambió, actualizalo y la cuenta se corrige.",
    "",
    `Dejar de recibir avisos de mi cartera: ${urlBaja}`,
  ]
    .join("\n")
    .replace(/\u00a0/g, " ");

  return { asunto, html, texto };
}
