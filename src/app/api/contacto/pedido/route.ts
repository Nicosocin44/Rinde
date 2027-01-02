import { site } from "@/config/site";
import { hoyAR } from "@/lib/calculos/fechas";
import { armarMailPedido, codigoDePedido } from "@/lib/contacto/pedidos";
import { claveDeConexion, Limitador, pedidoSchema } from "@/lib/contacto/reglas";
import { enviarMail, envioConfigurado } from "@/lib/informe/envio";

/** Límites propios: que se llene el formulario de contacto no puede frenar una baja. */
const limite = new Limitador(5, 60 * 60_000);
const limiteTotal = new Limitador(100, 24 * 60 * 60_000);

const json = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Botón de arrepentimiento y botón de baja, sin cuenta ni sesión. El pedido le llega por mail a Rinde y la persona recibe
 * su código en la misma pantalla. No cancela solo: cualquiera podría escribir el mail de otro.
 */
export async function POST(req: Request) {
  const datos = pedidoSchema.safeParse(await req.json().catch(() => null));
  if (!datos.success) return json({ error: "Revisá el mail: parece que tiene un error." }, 400);
  const { tramite, email, sitio } = datos.data;
  const dia = hoyAR();
  const codigo = codigoDePedido({ tramite, email }, dia);
  if (sitio) return json({ codigo });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "sin-ip";
  const escribinos = `Escribinos a ${site.contacto} y lo hacemos igual.`;
  if (!limite.permitir(claveDeConexion(ip))) return json({ error: `Mandaste varios pedidos seguidos. ${escribinos}` }, 429);
  if (!envioConfigurado() || !limiteTotal.permitir("todos")) return json({ error: `No pudimos recibirlo. ${escribinos}` }, 503);

  try {
    await enviarMail({ para: site.contacto, responderA: email, ...armarMailPedido({ tramite, email }, codigo), idempotencia: `pedido-${dia}-${codigo}` });
    return json({ codigo });
  } catch (e) {
    console.error("[pedido]", e instanceof Error ? e.message : e);
    return json({ error: `No pudimos recibirlo. Probá de nuevo en un rato. ${escribinos}` }, 502);
  }
}
