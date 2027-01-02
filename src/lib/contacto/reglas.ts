import { z } from "zod";
import { TRAMITES, type Tramite } from "./tramites";

/**
 * Formulario de contacto: qué se puede mandar, cómo se valida y cómo llega el mail a Rinde. Puro: lo usan el panel
 * (para avisar antes de enviar) y la ruta /api/contacto (que valida de nuevo, porque el navegador no es confiable).
 */

export const MOTIVOS = [
  { id: "consulta", nombre: "Una consulta", ayuda: "Contanos qué querés saber." },
  { id: "error", nombre: "Un dato está mal", ayuda: "Decinos en qué página y qué dato. Si sabés cuál es el correcto, también de dónde sale." },
  { id: "idea", nombre: "Una idea", ayuda: "¿Qué te gustaría ver en Rinde?" },
  { id: "pro", nombre: "Rinde Pro", ayuda: "Si es por un cobro, sumá el mail de tu cuenta de Mercado Pago." },
  { id: "prensa", nombre: "Prensa o alianzas", ayuda: "Contanos quién sos y qué tenés en mente." },
  { id: "otro", nombre: "Otro", ayuda: "Contanos." },
] as const;

export type MotivoId = (typeof MOTIVOS)[number]["id"];

export const LIMITES = { nombre: 80, email: 200, mensajeMin: 10, mensajeMax: 3000 } as const;

const IDS = MOTIVOS.map((m) => m.id) as [MotivoId, ...MotivoId[]];

/** Sin caracteres de control y con los espacios juntos: un nombre va en el asunto del mail, en una sola línea. */
const unaLinea = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();

/** El mensaje conserva los saltos de línea (y pasa los de Windows a "\n"). */
const conRenglones = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();

export const consultaSchema = z.object({
  motivo: z.enum(IDS),
  nombre: z.string().max(400).transform(unaLinea).pipe(z.string().min(1).max(LIMITES.nombre)),
  email: z.string().trim().pipe(z.email().max(LIMITES.email)),
  mensaje: z.string().max(LIMITES.mensajeMax * 2).transform(conRenglones).pipe(z.string().min(LIMITES.mensajeMin).max(LIMITES.mensajeMax)),
  /** Desde qué página escribió (solo la ruta, sin lo que va después del "?"). Si no sirve, se ignora. */
  pagina: z.string().max(200).regex(/^\/[^\s?#]*$/).optional().catch(undefined),
  /** Campo trampa: invisible para las personas. Si viene con algo, lo llenó un robot. */
  sitio: z.string().max(500).optional(),
});

export type Consulta = z.infer<typeof consultaSchema>;

/** Arrepentimiento o baja: solo qué y el mail, para no pedir ningún otro trámite. */
export const pedidoSchema = z.object({
  tramite: z.enum(Object.keys(TRAMITES) as [Tramite, ...Tramite[]]),
  email: z.string().trim().pipe(z.email().max(LIMITES.email)),
  /** Campo trampa: invisible para las personas. */
  sitio: z.string().max(500).optional(),
});

export type Pedido = z.infer<typeof pedidoSchema>;

/** El primer problema, dicho para la persona que escribe. */
export function mensajeDeError(error: z.ZodError): string {
  const problema = error.issues[0];
  switch (problema?.path[0]) {
    case "nombre":
      return problema.code === "too_big" ? `El nombre es muy largo: hasta ${LIMITES.nombre} caracteres.` : "Escribí tu nombre.";
    case "email":
      return "Revisá el mail: parece que tiene un error.";
    case "mensaje":
      return problema.code === "too_big"
        ? `La consulta es muy larga: hasta ${LIMITES.mensajeMax.toLocaleString("es-AR")} caracteres.`
        : `Contanos un poco más: al menos ${LIMITES.mensajeMin} caracteres.`;
    case "motivo":
      return "Elegí un motivo.";
    default:
      return "Revisá los datos y probá de nuevo.";
  }
}

export const nombreDelMotivo = (id: MotivoId) => MOTIVOS.find((m) => m.id === id)?.nombre ?? "Otro";

export function escaparHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** El mail que le llega a Rinde. Se responde con "Responder": la respuesta va al mail de quien escribió. */
export function armarMailContacto(c: Consulta): { asunto: string; texto: string; html: string } {
  const motivo = nombreDelMotivo(c.motivo);
  const asunto = `Contacto · ${motivo} · ${c.nombre}`.slice(0, 150);
  const datos = [`Motivo: ${motivo}`, `De: ${c.nombre} <${c.email}>`, ...(c.pagina ? [`Escribió desde: ${c.pagina}`] : [])];
  const texto = [...datos, "", c.mensaje, "", "—", `Respondé este mail y le llega a ${c.email}.`].join("\n");
  const html = [
    `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.5;color:#151515">`,
    `<p style="margin:0 0 16px;color:#555">${datos.map(escaparHtml).join("<br>")}</p>`,
    `<p style="margin:0 0 16px;white-space:pre-wrap">${escaparHtml(c.mensaje)}</p>`,
    `<p style="margin:0;color:#888;font-size:13px">Respondé este mail y le llega a ${escaparHtml(c.email)}.</p>`,
    `</div>`,
  ].join("");
  return { asunto, texto, html };
}

/**
 * De quién es una conexión, para el límite. En IPv6 cada casa recibe un bloque entero (/64) y puede cambiar de dirección
 * todas las veces que quiera: se cuenta el bloque, no la dirección.
 */
export function claveDeConexion(ip: string): string {
  const v4 = ip.match(/(?:^|:)(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (v4 || !ip.includes(":")) return v4 ?? ip;
  const [antes = "", despues] = ip.toLowerCase().split("::");
  const a = antes ? antes.split(":") : [];
  const b = despues ? despues.split(":") : [];
  const grupos = despues === undefined ? a : [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return grupos.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

/**
 * Límite de envíos por clave (la IP) en una ventana de tiempo. Vive en la memoria de cada instancia del servidor: no
 * es exacto, pero frena a quien manda la misma consulta veinte veces o a un robot simple.
 */
export class Limitador {
  private readonly envios = new Map<string, number[]>();

  constructor(
    private readonly maximo: number,
    private readonly ventanaMs: number,
    private readonly claves = 5000,
  ) {}

  permitir(clave: string, ahora = Date.now()): boolean {
    const recientes = (this.envios.get(clave) ?? []).filter((t) => ahora - t < this.ventanaMs);
    if (recientes.length >= this.maximo) {
      this.envios.set(clave, recientes);
      return false;
    }
    recientes.push(ahora);
    this.envios.delete(clave);
    this.envios.set(clave, recientes);
    // Para que la memoria no crezca sin fin: se olvidan las claves más viejas.
    while (this.envios.size > this.claves) this.envios.delete(this.envios.keys().next().value as string);
    return true;
  }
}
