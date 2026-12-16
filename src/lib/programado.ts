import { timingSafeEqual } from "node:crypto";
import { hoyAR, type FechaISO } from "@/lib/calculos";

/**
 * Las rutas programadas (informe semanal y alertas por mail) las llama Vercel Schedules (vercel.json) con `Authorization: Bearer <CRON_SECRET>`. Cualquier
 * otro pedido se rechaza. En la compu (pnpm dev, sin CRON_SECRET) se pueden llamar para probar.
 */
export function autorizado(req: Request): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return process.env.NODE_ENV === "development" && !process.env.VERCEL;
  const recibido = Buffer.from(req.headers.get("authorization") ?? "");
  const esperado = Buffer.from(`Bearer ${secreto}`);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

/** La corrida programada: el momento para el que estaba (sin el margen de Vercel) y su id. Null si se llamó a mano. */
export function corrida(req: Request): { programada: Date; id: string } | null {
  const programada = req.headers.get("ce-vssscheduledat");
  const id = req.headers.get("ce-id");
  if (!programada || !id || !Number.isFinite(Date.parse(programada))) return null;
  return { programada: new Date(programada), id };
}

/** El día del informe: el de la corrida programada o, a mano, el de hoy (o `?dia=AAAA-MM-DD`). */
export function diaDe(req: Request): FechaISO {
  const c = corrida(req);
  if (c) return hoyAR(c.programada);
  const dia = new URL(req.url).searchParams.get("dia");
  return dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : hoyAR();
}

export const respuesta = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });
