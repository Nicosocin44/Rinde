import { site } from "@/config/site";
import { sitioPublico, type Mail } from "@/lib/informe/mail";
import { esc } from "@/lib/informe/plantilla";

/**
 * El mail de una alerta de Rinde Pro: qué pidió la persona y cómo está ahora. Si en la misma revisión se cumplen varias,
 * van todas en un mail. Mismo diseño que el mail del informe semanal (tablas y estilos en línea).
 */

export type AlertaCumplida = { descripcion: string; mensaje: string };

const DISPLAY = "font-family:'Bricolage Grotesque',Helvetica,Arial,sans-serif;";
const HORA = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" });

const sinPunto = (x: string) => x.replace(/\.$/, "");

export function mailAlertas(cumplidas: readonly AlertaCumplida[], urlBaja: string, revisada: Date): Mail {
  const una = cumplidas.length === 1;
  const asunto = una ? sinPunto(cumplidas[0]!.mensaje) : `Se cumplieron ${cumplidas.length} de tus alertas`;
  const hora = HORA.format(revisada);
  const sitio = sitioPublico();

  const filas = cumplidas
    .map(
      (c, i) => `<tr><td class="pad" style="padding:${i === 0 ? 6 : 18}px 32px 0;">
    <div style="font-size:12px;color:#66655f;padding-bottom:4px;">Tu alerta: ${esc(c.descripcion)}</div>
    <div style="${DISPLAY}font-weight:800;font-size:24px;line-height:1.15;letter-spacing:-0.6px;">${esc(c.mensaje)}</div>
  </td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rinde · Alerta</title>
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
<div style="display:none;max-height:0;overflow:hidden;">${esc(cumplidas.map((c) => c.descripcion).join(" · "))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3ef;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" class="contenedor" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:'Instrument Sans',Helvetica,Arial,sans-serif;color:#111110;">
  <tr><td class="pad" style="padding:28px 32px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="${DISPLAY}font-weight:800;font-size:26px;letter-spacing:-1.4px;line-height:1;">rinde<span style="color:#ffc93c;font-size:15px;vertical-align:baseline;">●</span></td>
      <td align="right" style="font-size:12px;color:#66655f;">${una ? "Alerta" : "Alertas"} · Pro</td>
    </tr></table>
  </td></tr>
  ${filas}
  <tr><td class="pad" style="padding:14px 32px 0;font-size:13px;color:#66655f;">Lo vimos a las ${esc(hora)}. Te avisamos de nuevo si deja de cumplirse y vuelve a cumplirse (como mucho, una vez cada 12 horas).</td></tr>
  <tr><td class="pad" style="padding:22px 32px 8px;">
    <a href="${sitio}/alertas" style="display:inline-block;background:#111110;color:#ffffff;font-weight:600;font-size:14px;text-decoration:none;padding:11px 20px;border-radius:999px;">Ver mis alertas</a>
  </td></tr>
  <tr><td class="pad" style="padding:20px 32px 28px;font-size:12px;line-height:1.55;color:#66655f;">
    Te llega porque tenés Rinde Pro y creaste esta alerta. <a href="${esc(urlBaja)}" style="color:#66655f;">Dejar de recibir alertas por mail</a> · ${site.contacto}
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const texto = [
    una ? "Rinde · Alerta Pro" : "Rinde · Alertas Pro",
    "",
    ...cumplidas.flatMap((c) => [`Tu alerta: ${c.descripcion}`, c.mensaje, ""]),
    `Lo vimos a las ${hora}.`,
    `Ver mis alertas: ${sitio}/alertas`,
    "",
    `Dejar de recibir alertas por mail: ${urlBaja}`,
  ].join("\n");

  return { asunto, html, texto };
}
