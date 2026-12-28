import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { PRO_ACTIVO } from "@/config/pro";
import { devolverFoto, esImagen, fotosUsadas, leerFoto, quedan, usarFoto } from "@/lib/cartera/fotos/servidor";
import { FOTOS, TIPOS_IMAGEN } from "@/lib/cartera/fotos/reglas";
import { esPro } from "@/lib/pro/estado";
import { leerSuscripcion, usuarioDelPedido } from "@/lib/pro/servidor";

/**
 * Cargar la cartera con fotos de la tenencia o de las operaciones, solo para Rinde Pro.
 * GET: si la persona puede usarlo y cuántas fotos le quedan hoy.
 * POST: una foto (ya achicada en el navegador, en base64) → las posiciones y los movimientos que se leyeron, para la vista previa.
 * La foto no se guarda: va a Anthropic y se descarta.
 */

export const maxDuration = 60;

const SIN_LECTURA = "No pudimos leer esa captura. Probá de nuevo; no se descontó.";

const json = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

const Pedido = z.object({ imagen: z.string().min(100).max(FOTOS.largoMaximo), tipo: z.enum(TIPOS_IMAGEN) });

type Acceso = { ok: true; userId: string } | { ok: false; respuesta: Response };

async function acceso(req: Request): Promise<Acceso> {
  if (!PRO_ACTIVO) return { ok: false, respuesta: json({ error: "Subir capturas todavía no está disponible." }, 404) };
  const usuario = await usuarioDelPedido(req).catch(() => null);
  if (!usuario) return { ok: false, respuesta: json({ error: "Ingresá con tu mail para subir capturas.", sesion: false }, 401) };
  const suscripcion = await leerSuscripcion(usuario.id).catch(() => undefined);
  if (suscripcion === undefined) return { ok: false, respuesta: json({ error: "No pudimos revisar tu plan. Probá de nuevo en un rato." }, 502) };
  if (!esPro(suscripcion)) return { ok: false, respuesta: json({ error: "Subir capturas es parte de Rinde Pro.", sesion: true, pro: false }, 403) };
  return { ok: true, userId: usuario.id };
}

export async function GET(req: Request) {
  const a = await acceso(req);
  if (!a.ok) return a.respuesta;
  const usadas = await fotosUsadas(a.userId).catch(() => null);
  return json({ quedan: usadas === null ? null : quedan(usadas), porDia: FOTOS.porDia });
}

export async function POST(req: Request) {
  const a = await acceso(req);
  if (!a.ok) return a.respuesta;
  const { userId } = a;

  const pedido = Pedido.safeParse(await req.json().catch(() => null));
  if (!pedido.success || !esImagen(pedido.data.imagen, pedido.data.tipo)) return json({ error: "Esa imagen no se puede leer. Subí una captura en JPG, PNG o WebP." }, 400);
  if (!process.env.ANTHROPIC_API_KEY && process.env.VERCEL) return json({ error: "Subir capturas no está disponible en este momento." }, 503);

  let uso;
  try {
    uso = await usarFoto(userId);
  } catch (e) {
    console.error("[fotos] cupo:", e instanceof Error ? e.message : e);
    return json({ error: "Subir capturas no está disponible en este momento." }, 503);
  }
  if (!uso.ok) {
    return uso.motivo === "cupo"
      ? json({ error: `Ya leímos tus ${FOTOS.porDia} capturas de hoy. Mañana tenés ${FOTOS.porDia} más.`, quedan: 0 }, 429)
      : json({ error: "Hoy se leyeron muchas capturas y el servicio se tomó un descanso. Volvé mañana." }, 503);
  }
  const restantes = quedan(uso.usadas);

  try {
    const r = await leerFoto(pedido.data.imagen, pedido.data.tipo, req.signal);
    if (r.estado === "ok") return json({ lectura: r.lectura, quedan: restantes });
    await devolverFoto(userId);
    return json({ error: r.estado === "rechazo" ? "Esa imagen no se puede leer. Probá con una captura de tu tenencia o de tus operaciones." : SIN_LECTURA, quedan: restantes + 1 }, 422);
  } catch (e) {
    // Si la persona cerró la pantalla a mitad de la lectura, la foto cuenta (los tokens ya se gastaron).
    if (e instanceof Anthropic.APIUserAbortError) return json({ error: "Cancelado." }, 499);
    console.error("[fotos] lectura:", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e instanceof Error ? e.message : e);
    await devolverFoto(userId);
    const ocupado = e instanceof Anthropic.RateLimitError || (e instanceof Anthropic.APIError && e.status === 529);
    return json({ error: ocupado ? "Hay muchas capturas leyéndose. Probá en un minuto; no se descontó." : SIN_LECTURA, quedan: restantes + 1 }, ocupado ? 503 : 502);
  }
}
