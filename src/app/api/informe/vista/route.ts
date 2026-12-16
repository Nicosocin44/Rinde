import { carteraDelUsuario } from "@/lib/informe/cartera";
import { mailInforme, sitioPublico } from "@/lib/informe/mail";
import { abrirImpresora, cargarFuentes } from "@/lib/informe/pdf";
import { htmlInforme } from "@/lib/informe/plantilla";
import { prepararInforme } from "@/lib/informe/proceso";
import { autorizado, diaDe, respuesta } from "@/lib/programado";

/**
 * Vista previa del informe, sin guardar ni mandar nada: `?formato=pdf|html|mail&dia=AAAA-MM-DD&cartera=<id de usuario>`.
 * Con el mismo secreto que las corridas programadas (en la compu, libre).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 800;

export async function GET(req: Request) {
  if (!autorizado(req)) return respuesta({ error: "No autorizado" }, 401);
  const params = new URL(req.url).searchParams;
  const formato = params.get("formato") ?? "pdf";
  const usuario = params.get("cartera");
  try {
    const contenido = await prepararInforme(diaDe(req), { guardar: false });
    if (formato === "mail") {
      const mail = mailInforme(contenido, `${sitioPublico()}/mail/baja`);
      return new Response(mail.html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }
    const cartera = usuario && /^[0-9a-f-]{36}$/i.test(usuario) ? await carteraDelUsuario(usuario, contenido) : null;
    const html = htmlInforme(contenido, cartera, await cargarFuentes());
    if (formato === "html") return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (formato === "json") return respuesta(contenido);
    const impresora = await abrirImpresora();
    try {
      const pdf = await impresora.pdf(html);
      return new Response(new Uint8Array(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="informe-${contenido.semana}.pdf"`, "cache-control": "no-store" } });
    } finally {
      await impresora.cerrar();
    }
  } catch (e) {
    console.error("[informe] vista:", e instanceof Error ? e.message : e);
    return respuesta({ error: "No se pudo armar la vista previa" }, 500);
  }
}
