import { site } from "@/config/site";
import { delta, pesos } from "@/lib/format";
import { diaCorto, finDeSemana, hora, rangoSemana } from "./fechas";
import { esc } from "./plantilla";
import type { CarteraInforme, ContenidoInforme } from "./tipos";

/**
 * El mail del informe semanal Pro: lo principal de la semana y el PDF adjunto. Tablas y estilos en línea, como piden
 * los clientes de correo (es el diseño del mail aprobado el 15/12/2026, con el recuadro de Pro cambiado por el aviso
 * del adjunto). La tipografía de la marca carga en Apple Mail e iOS; en Gmail cae en Helvetica/Arial.
 */

const DISPLAY = "font-family:'Bricolage Grotesque',Helvetica,Arial,sans-serif;";
const COLOR = { gana: "#0b7a48", pierde: "#c2353a", neutro: "#66655f" } as const;

export type Mail = { asunto: string; html: string; texto: string };

/** La URL pública del sitio para los links de los mails (nunca localhost: el mail se lee en otro lado). */
export function sitioPublico(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return url.startsWith("https://") ? url.replace(/\/$/, "") : "https://www.donderinde.com.ar";
}

/** "Tu cartera esta semana": cuánto vale, cuánto se movió y qué hay para hacer. Vacío si no tiene cartera en su cuenta. */
function bloqueCartera(cartera: CarteraInforme): string {
  if (!cartera) return "";
  const ideas = cartera.ideas
    .map(
      (i) => `<div style="padding-top:14px;">
      <div style="font-weight:600;font-size:15px;line-height:1.35;">${esc(i.titulo)}</div>
      <div style="font-size:14px;line-height:1.5;color:#4d4c48;padding-top:3px;">${esc(i.cuenta)}</div>
    </div>`,
    )
    .join("");
  const tono = cartera.variacion > 0 ? COLOR.gana : cartera.variacion < 0 ? COLOR.pierde : COLOR.neutro;
  return `<tr><td class="pad" style="padding:22px 32px 6px;">
    <div style="font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#66655f;padding-bottom:8px;">Tu cartera esta semana</div>
    <div style="border-top:2px solid #111110;padding-top:12px;">
      <span style="${DISPLAY}font-weight:800;font-size:26px;line-height:1.1;letter-spacing:-0.8px;">${esc(pesos(cartera.total, 0))}</span>
      <span style="font-weight:600;font-size:15px;color:${tono};white-space:nowrap;padding-left:8px;">${esc(delta(cartera.variacion, 1))}</span>
    </div>${ideas}
    <div style="padding-top:12px;font-size:13px;"><a href="${sitioPublico()}/cartera" style="color:#1766c2;text-decoration:none;">Ver mi cartera →</a></div>
  </td></tr>`;
}

export function mailInforme(c: ContenidoInforme, urlBaja: string, cartera: CarteraInforme = null): Mail {
  const r = c.redaccion;
  const rango = rangoSemana(c.lunes, finDeSemana(c.lunes, c.ultimo)).replace(/ de \d{4}$/, "");
  const numeros = c.cifras.filter((x) => ["mep", "oficial", "blue", "riesgo", "merval"].includes(x.id));
  const filasNumeros = numeros
    .map((x, i) => {
      const borde = i < numeros.length - 1 ? "border-bottom:1px solid #e6e5df;" : "";
      // El Merval no tiene un precio para mostrar: su variación va en la columna de los cambios, como la de los demás.
      const [valor, cambio] = x.id === "merval" ? [x.detalle ?? "", x.valor] : [x.valor, x.detalle ?? ""];
      const estiloValor = x.id === "merval" ? "color:#66655f;font-size:13px;" : "font-weight:600;font-size:18px;";
      return `<tr><td style="padding:11px 0;${borde}">${esc(x.nombre)}</td><td class="${x.id === "merval" ? "" : "num"}" align="right" style="padding:11px 0;${borde}${estiloValor}">${esc(valor)}</td><td align="right" style="padding:11px 0 11px 14px;${borde}color:${COLOR[x.tono]};font-weight:600;white-space:nowrap;">${esc(cambio)}</td></tr>`;
    })
    .join("");
  const noticias = r.noticias
    .slice(0, 3)
    .map((n, i) => {
      const f = n.fuentes[0];
      return `<tr><td class="pad" style="padding:${i === 0 ? 8 : 14}px 32px 8px;">
    <div style="${DISPLAY}font-weight:700;font-size:18px;line-height:1.25;">${esc(n.titulo)}</div>
    <div style="font-size:15px;line-height:1.5;color:#4d4c48;padding-top:4px;">${esc(n.resumen)}</div>
    ${f ? `<div style="font-size:13px;padding-top:6px;"><a href="${esc(f.url)}" style="color:#1766c2;text-decoration:none;">Leer en ${esc(f.medio)} →</a></div>` : ""}
  </td></tr>`;
    })
    .join("");
  const agenda = c.agenda.slice(0, 4);
  const filasAgenda = agenda
    .map((a, i) => {
      const borde = i < agenda.length - 1 ? "border-bottom:1px solid #e6e5df;" : "";
      const h = hora(a.hora);
      return `<tr><td style="padding:9px 12px 9px 0;${borde}white-space:nowrap;font-weight:600;vertical-align:top;">${esc(diaCorto(a.fecha))}${h ? ` · ${esc(h)}` : ""}</td><td style="padding:9px 0;${borde}color:#111110;">${esc(a.titulo)}${a.detalle ? ` <span style="color:#66655f;">· ${esc(a.detalle)}</span>` : ""}</td></tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rinde · Informe semanal</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  body { margin: 0; padding: 0; background: #f4f3ef; }
  @media (max-width: 620px) {
    .contenedor { width: 100% !important; }
    .pad { padding-left: 20px !important; padding-right: 20px !important; }
    .num { font-size: 17px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f4f3ef;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(r.resumenMail)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3ef;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" class="contenedor" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:'Instrument Sans',Helvetica,Arial,sans-serif;color:#111110;">
  <tr><td class="pad" style="padding:28px 32px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="${DISPLAY}font-weight:800;font-size:26px;letter-spacing:-1.4px;line-height:1;">rinde<span style="color:#ffc93c;font-size:15px;vertical-align:baseline;">●</span></td>
      <td align="right" style="font-size:12px;color:#66655f;">Informe semanal · Pro</td>
    </tr></table>
  </td></tr>
  <tr><td class="pad" style="padding:20px 32px 4px;">
    <div style="font-size:12px;color:#66655f;padding-bottom:8px;">La semana ${esc(rango)}</div>
    <div style="${DISPLAY}font-weight:800;font-size:30px;line-height:1.05;letter-spacing:-1px;">${esc(r.titulo)}</div>
    <div style="font-size:15px;line-height:1.5;color:#4d4c48;padding-top:10px;">${esc(r.bajada)}</div>
  </td></tr>
  <tr><td class="pad" style="padding:22px 32px 6px;">
    <div style="font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#66655f;padding-bottom:8px;">Los números de la semana</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid #111110;font-size:15px;">${filasNumeros}</table>
    <div style="font-size:12px;color:#66655f;padding-top:8px;">${esc(c.notaCifras)}</div>
  </td></tr>
  ${bloqueCartera(cartera)}
  ${
    noticias
      ? `<tr><td class="pad" style="padding:22px 32px 4px;">
    <div style="font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#66655f;padding-bottom:4px;">Tres noticias que importan</div>
  </td></tr>${noticias}`
      : ""
  }
  ${
    filasAgenda
      ? `<tr><td class="pad" style="padding:22px 32px 6px;">
    <div style="font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#66655f;padding-bottom:8px;">Lo que viene</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.45;border-top:2px solid #111110;">${filasAgenda}</table>
  </td></tr>`
      : ""
  }
  <tr><td class="pad" style="padding:24px 32px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#111110;border-radius:14px;"><tr><td style="padding:20px 22px;color:#f4f3ef;">
      <div style="${DISPLAY}font-weight:800;font-size:19px;letter-spacing:-0.4px;">El informe completo va adjunto</div>
      <div style="font-size:14px;line-height:1.5;color:#c9c8c1;padding-top:6px;">Un PDF con los gráficos de la semana, todas las noticias, dónde rindió más la plata y cómo le fue a tu cartera.</div>
      <div style="padding-top:14px;"><a href="${sitioPublico()}" style="display:inline-block;background:#ffc93c;color:#111110;font-weight:600;font-size:14px;text-decoration:none;padding:10px 18px;border-radius:999px;">Ir a Rinde</a></div>
    </td></tr></table>
  </td></tr>
  <tr><td class="pad" style="padding:20px 32px 28px;font-size:12px;line-height:1.55;color:#66655f;">
    Te llega porque tenés Rinde Pro. <a href="${esc(urlBaja)}" style="color:#66655f;">Dejar de recibir el informe</a> · ${site.contacto}
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const texto = [
    `Rinde · Informe semanal Pro · la semana ${rango}`,
    "",
    r.titulo,
    "",
    r.bajada,
    "",
    ...numeros.map((x) => `${x.nombre}: ${x.valor}${x.detalle ? ` (${x.detalle})` : ""}`),
    "",
    ...(cartera ? [`Tu cartera esta semana: ${pesos(cartera.total, 0)} (${delta(cartera.variacion, 1)})`, ...cartera.ideas.flatMap((i) => [i.titulo, i.cuenta]), ""] : []),
    ...r.noticias.slice(0, 3).flatMap((n) => [n.titulo, n.resumen, n.fuentes[0] ? `Leer en ${n.fuentes[0].medio}: ${n.fuentes[0].url}` : "", ""]),
    "El informe completo va adjunto en PDF.",
    "",
    `Dejar de recibir el informe: ${urlBaja}`,
  ]
    .join("\n")
    .replace(/ /g, " ");

  return { asunto: `${r.titulo} · Informe semanal Rinde Pro`, html, texto };
}
