import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { PRO_ACTIVO } from "@/config/pro";
import { esPro } from "@/lib/pro/estado";
import { leerSuscripcion, usuarioDelPedido } from "@/lib/pro/servidor";
import { responder, type Turno } from "@/lib/rindecito/charla";
import { devolverPregunta, preguntasUsadas, quedan, usarPregunta } from "@/lib/rindecito/cupo";
import { claveDeFirma, firmaValida, firmar } from "@/lib/rindecito/firma";
import { RINDECITO } from "@/lib/rindecito/reglas";

/**
 * Rindecito, solo para Rinde Pro.
 * GET: si la persona puede usarlo y cuántas preguntas le quedan hoy.
 * POST: una pregunta. Responde NDJSON: {"t": "..."} con cada pedazo del texto, {"r": n} si hay que borrar los últimos
 * n caracteres, y al final {"fin": true, "texto", "firma", "quedan"} o {"error", "quedan"}. Desde Metas
 * ("pantalla": "metas"), cuando entiende la meta termina con {"meta", "quedan"}.
 */

export const maxDuration = 60;

const RECHAZO = "Eso no lo puedo responder. Probá con otra pregunta sobre el dólar, las tasas o los mercados.";
const SIN_RESPUESTA = "No pude armar la respuesta. Probá de nuevo; esta pregunta no se descontó.";

const json = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

const Pedido = z.object({
  mensajes: z
    .array(
      z.discriminatedUnion("rol", [
        z.object({ rol: z.literal("usuario"), texto: z.string().trim().min(1).max(RINDECITO.largoPregunta) }),
        z.object({ rol: z.literal("rindecito"), texto: z.string().min(1).max(4000), firma: z.string().max(100) }),
      ]),
    )
    .min(1)
    .max(RINDECITO.preguntasPorCharla * 2 - 1),
  pantalla: z.literal("metas").optional(),
});

type Acceso = { ok: true; userId: string } | { ok: false; respuesta: Response };

async function acceso(req: Request): Promise<Acceso> {
  if (!PRO_ACTIVO) return { ok: false, respuesta: json({ error: "Rindecito todavía no está disponible." }, 404) };
  const usuario = await usuarioDelPedido(req).catch(() => null);
  if (!usuario) return { ok: false, respuesta: json({ error: "Ingresá con tu mail para usar Rindecito.", sesion: false }, 401) };
  const suscripcion = await leerSuscripcion(usuario.id).catch(() => undefined);
  if (suscripcion === undefined) return { ok: false, respuesta: json({ error: "No pudimos revisar tu plan. Probá de nuevo en un rato." }, 502) };
  if (!esPro(suscripcion)) return { ok: false, respuesta: json({ error: "Rindecito es parte de Rinde Pro.", sesion: true, pro: false }, 403) };
  return { ok: true, userId: usuario.id };
}

export async function GET(req: Request) {
  const a = await acceso(req);
  if (!a.ok) return a.respuesta;
  const usadas = await preguntasUsadas(a.userId).catch(() => null);
  return json({ sesion: true, pro: true, quedan: usadas === null ? null : quedan(usadas), porDia: RINDECITO.preguntasPorDia });
}

export async function POST(req: Request) {
  const a = await acceso(req);
  if (!a.ok) return a.respuesta;
  const { userId } = a;

  const pedido = Pedido.safeParse(await req.json().catch(() => null));
  if (!pedido.success) return json({ error: "La pregunta no es válida (hasta 400 caracteres)." }, 400);
  const turnos = pedido.data.mensajes;
  const clave = claveDeFirma();
  if (!clave) return json({ error: "Rindecito no está disponible en este momento." }, 503);
  // La charla alterna pregunta y respuesta, empieza y termina con una pregunta, y cada respuesta tiene que ser nuestra.
  const enOrden = turnos.every((t, i) => t.rol === (i % 2 === 0 ? "usuario" : "rindecito"));
  const firmadas = turnos.every((t) => t.rol === "usuario" || firmaValida(clave, userId, t.texto, t.firma));
  if (!enOrden || turnos.at(-1)?.rol !== "usuario" || !firmadas) return json({ error: "Empezá una charla nueva." }, 400);

  let uso;
  try {
    uso = await usarPregunta(userId);
  } catch (e) {
    console.error("[rindecito] cupo:", e instanceof Error ? e.message : e);
    return json({ error: "Rindecito no está disponible en este momento." }, 503);
  }
  if (!uso.ok) {
    return uso.motivo === "cupo"
      ? json({ error: `Ya hiciste las ${RINDECITO.preguntasPorDia} preguntas de hoy. Mañana tenés ${RINDECITO.preguntasPorDia} más.`, quedan: 0 }, 429)
      : json({ error: "Rindecito tuvo muchas consultas hoy y se tomó un descanso. Volvé mañana." }, 503);
  }
  const restantes = quedan(uso.usadas);

  const codificar = new TextEncoder();
  const cuerpo = new ReadableStream<Uint8Array>({
    async start(control) {
      const enviar = (x: unknown) => {
        try {
          control.enqueue(codificar.encode(`${JSON.stringify(x)}\n`));
        } catch {
          // La persona cerró el panel: no hay a quién mandarle.
        }
      };
      const terminar = (texto: string) => enviar({ fin: true, texto, firma: firmar(clave, userId, texto), quedan: restantes });
      try {
        const historia: Turno[] = turnos.map((t) => ({ rol: t.rol, texto: t.texto }));
        const r = await responder(historia, { texto: (t) => enviar({ t }), descartar: (r) => enviar({ r }) }, { signal: req.signal, enMetas: pedido.data.pantalla === "metas" });
        if (r.estado === "ok") terminar(r.texto);
        else if (r.estado === "meta") enviar({ meta: r.meta, quedan: restantes });
        else if (r.estado === "rechazo") terminar(RECHAZO);
        else {
          await devolverPregunta(userId);
          enviar({ error: SIN_RESPUESTA, quedan: restantes + 1 });
        }
      } catch (e) {
        // Si la persona cerró el panel a mitad de respuesta, la pregunta cuenta (los tokens ya se gastaron).
        if (!(e instanceof Anthropic.APIUserAbortError)) {
          console.error("[rindecito] respuesta:", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e instanceof Error ? e.message : e);
          await devolverPregunta(userId);
          enviar({ error: e instanceof Anthropic.RateLimitError ? "Rindecito está con muchas consultas. Probá en un minuto; esta pregunta no se descontó." : SIN_RESPUESTA, quedan: restantes + 1 });
        }
      } finally {
        try {
          control.close();
        } catch {
          // Ya estaba cerrado: la persona se fue.
        }
      }
    },
  });
  return new Response(cuerpo, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
