import { createHash } from "node:crypto";
import { hoyAR } from "@/lib/calculos";
import { NO_HABILES_RESPALDO } from "@/lib/calendario/no-habiles";
import { leerCartera } from "@/lib/cartera/servidor";
import { enCantidadesDeHoy } from "@/lib/cartera/divisiones";
import { analizarCartera, anioDeLaPrimera } from "@/lib/cartera/valuacion";
import { cargarPreciosCartera } from "@/lib/data/servicios/cartera";
import { linksDeBaja, tokenDeBaja } from "@/lib/informe/baja";
import { enviarMail, envioConfigurado } from "@/lib/informe/envio";
import { sitioPublico } from "@/lib/informe/mail";
import { ideasDeCartera } from "@/lib/insights/cartera";
import type { Idea } from "@/lib/insights/reglas";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { todas, usuariosConMail } from "@/lib/pro/usuarios";
import { elegirAvisos } from "./elegir";
import { mailAvisos } from "./mail";

/**
 * Avisos de la cartera por mail (Rinde Pro). Una vez por día hábil (vercel.json): analiza la cartera guardada en la
 * cuenta de cada usuario Pro, con los mismos precios y las mismas reglas que Mi cartera, y manda lo que haya para avisar
 * (elegir.ts dice qué y cada cuánto).
 *
 * Como en las alertas, cada aviso se "reclama" en la base antes de mandar: si Vercel llama dos veces a la vez, sale un
 * solo mail. Si el mail falla, se libera y se reintenta al día siguiente.
 */

export type ResultadoAvisos = { usuarios: number; conCartera: number; mails: number; avisos: number; fallidos: number; motivo?: string };

type Enviado = { user_id: string; aviso: string; enviado: string };

async function ideasDe(userId: string, hoy: string): Promise<Idea[] | null> {
  const { activos, movimientos: cargados } = await leerCartera(userId);
  if (!activos.length || !cargados.length) return null;
  const precios = await cargarPreciosCartera(activos.map((a) => a.id), anioDeLaPrimera(cargados, hoy) ?? undefined);
  const { movimientos } = enCantidadesDeHoy(cargados, precios);
  const analisis = analizarCartera(activos, movimientos, precios, hoy);
  return ideasDeCartera({ activos, movimientos, analisis, precios, feriados: NO_HABILES_RESPALDO.sinLiquidacion });
}

/** Anota el aviso antes de mandarlo. false si otra corrida lo anotó primero. */
async function reclamar(userId: string, idea: Idea, antes: string | undefined, ahora: Date): Promise<boolean> {
  const sb = supabaseAdmin();
  const enviado = ahora.toISOString();
  const r =
    antes === undefined
      ? await sb.from("cartera_avisos").upsert({ user_id: userId, aviso: idea.id, enviado }, { onConflict: "user_id,aviso", ignoreDuplicates: true }).select("aviso")
      : await sb.from("cartera_avisos").update({ enviado }).eq("user_id", userId).eq("aviso", idea.id).eq("enviado", antes).select("aviso");
  if (r.error) throw new Error(`cartera_avisos: ${r.error.message}`);
  return Boolean(r.data?.length);
}

/** El mail no salió: el aviso vuelve a quedar como estaba. */
async function liberar(userId: string, idea: Idea, antes: string | undefined): Promise<void> {
  const tabla = supabaseAdmin().from("cartera_avisos");
  const { error } = await (antes === undefined ? tabla.delete() : tabla.update({ enviado: antes })).eq("user_id", userId).eq("aviso", idea.id);
  if (error) console.error("[avisos] liberar:", error.message);
}

export async function avisarCarteras(ahora = new Date()): Promise<ResultadoAvisos> {
  const resultado: ResultadoAvisos = { usuarios: 0, conCartera: 0, mails: 0, avisos: 0, fallidos: 0 };
  if (!envioConfigurado()) return { ...resultado, motivo: "Falta RESEND_API_KEY: no se revisa nada." };
  const sb = supabaseAdmin();
  const [usuarios, enviados, alertas] = await Promise.all([
    usuariosConMail("cartera", ahora),
    todas<Enviado>((d, h) => sb.from("cartera_avisos").select("user_id, aviso, enviado").order("user_id").order("aviso").range(d, h)),
    todas<{ user_id: string }>((d, h) => sb.from("alertas").select("user_id").eq("activa", true).eq("datos->>tipo", "vencimiento").order("user_id").order("id").range(d, h)),
  ]);
  const conMailDeAlertas = alertas.length ? await usuariosConMail("alertas", ahora) : new Set<string>();
  const alertaDeVencimiento = new Set(alertas.map((a) => a.user_id).filter((u) => conMailDeAlertas.has(u)));
  const porUsuario = new Map<string, Map<string, string>>();
  for (const e of enviados) porUsuario.set(e.user_id, (porUsuario.get(e.user_id) ?? new Map<string, string>()).set(e.aviso, e.enviado));

  const hoy = hoyAR(ahora);
  const base = sitioPublico();
  resultado.usuarios = usuarios.size;
  for (const userId of usuarios) {
    const antes = porUsuario.get(userId) ?? new Map<string, string>();
    const reclamadas: Idea[] = [];
    try {
      const ideas = await ideasDe(userId, hoy);
      if (!ideas) continue;
      resultado.conCartera++;
      for (const idea of elegirAvisos(ideas, antes, ahora, { alertaDeVencimiento: alertaDeVencimiento.has(userId) })) {
        if (await reclamar(userId, idea, antes.get(idea.id), ahora)) reclamadas.push(idea);
      }
      if (!reclamadas.length) continue;
      const { data, error } = await sb.auth.admin.getUserById(userId);
      const email = data.user?.email;
      if (error || !email) throw new Error(`Sin mail: ${error?.message ?? "el usuario no tiene mail"}`);
      const baja = linksDeBaja(base, await tokenDeBaja(userId), "cartera");
      const mail = mailAvisos(reclamadas, baja.url);
      const clave = createHash("sha256").update(`${userId}|${reclamadas.map((i) => i.id).join(",")}|${ahora.toISOString()}`).digest("hex").slice(0, 40);
      await enviarMail({ para: email, asunto: mail.asunto, html: mail.html, texto: mail.texto, baja, idempotencia: `cartera-${clave}` });
      resultado.mails++;
      resultado.avisos += reclamadas.length;
    } catch (e) {
      console.error(`[avisos] No se pudo avisar a ${userId}:`, e instanceof Error ? e.message : e);
      resultado.fallidos++;
      await Promise.all(reclamadas.map((i) => liberar(userId, i, antes.get(i.id))));
    }
  }
  return resultado;
}

