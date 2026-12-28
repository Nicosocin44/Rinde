import { createHash } from "node:crypto";
import { site } from "@/config/site";
import { armarMailContacto, claveDeConexion, consultaSchema, Limitador, mensajeDeError } from "@/lib/contacto/reglas";
import { enviarMail, envioConfigurado } from "@/lib/informe/envio";

/** Hasta 5 consultas por hora desde la misma conexión. */
const limite = new Limitador(5, 60 * 60_000);
/** Y hasta 50 por día entre todos. */
const limiteTotal = new Limitador(50, 24 * 60 * 60_000);

const json = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Formulario de contacto: valida la consulta y la manda por mail a Rinde, con "Responder" apuntando a quien escribió.
 * No se guarda en ninguna base.
 */
export async function POST(req: Request) {
  const datos = consultaSchema.safeParse(await req.json().catch(() => null));
  if (!datos.success) return json({ error: mensajeDeError(datos.error) }, 400);
  const consulta = datos.data;
  // Lo llenó un robot: se le contesta como si hubiera salido, para que no pruebe de nuevo.
  if (consulta.sitio) return json({ ok: true });

  // En Vercel, x-forwarded-for trae la IP de quien escribe (Vercel la pisa: no se puede inventar).
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "sin-ip";
  if (!limite.permitir(claveDeConexion(ip))) return json({ error: "Mandaste varias consultas seguidas. Probá de nuevo en un rato." }, 429);
  if (!envioConfigurado() || !limiteTotal.permitir("todos")) return json({ error: `No pudimos enviarla. Escribinos a ${site.contacto}.` }, 503);

  const mail = armarMailContacto(consulta);
  try {
    await enviarMail({
      para: site.contacto,
      responderA: consulta.email,
      ...mail,
      // Si el botón se toca dos veces, o un reintento repite el pedido, Resend no manda el mismo mail dos veces.
      idempotencia: `contacto-${createHash("sha256").update(`${consulta.email}\n${consulta.mensaje}`).digest("hex").slice(0, 40)}`,
    });
    return json({ ok: true });
  } catch (e) {
    console.error("[contacto]", e instanceof Error ? e.message : e);
    return json({ error: `No pudimos enviarla. Probá de nuevo en un rato o escribinos a ${site.contacto}.` }, 502);
  }
}
