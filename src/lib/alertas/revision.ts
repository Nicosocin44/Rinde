import { createHash } from "node:crypto";
import type { Activo } from "@/lib/calculos/cartera";
import { diasEntre, hoyAR, type FechaISO } from "@/lib/calculos/fechas";
import { fotoMercado } from "@/lib/data/servicios/alertas";
import { preciosDeActivos } from "@/lib/data/servicios/precios";
import { linksDeBaja, tokenDeBaja } from "@/lib/informe/baja";
import { enviarMail, envioConfigurado } from "@/lib/informe/envio";
import { sitioPublico } from "@/lib/informe/mail";
import { esPro, type Suscripcion } from "@/lib/pro/estado";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { decidir, ESPERA_ENTRE_MAILS_MS, type Decision, type EstadoAviso } from "./aviso";
import { describir, evaluar, type Alerta, type FotoMercado, type Resultado } from "./evaluar";
import { mailAlertas } from "./mail";

/**
 * Alertas por mail de Rinde Pro. Cada 10 minutos (vercel.json): lee las alertas activas de los usuarios Pro, las
 * evalúa con la misma foto del mercado que usa el sitio y manda un mail por usuario con las que empezaron a cumplirse.
 *
 * Que nadie reciba dos veces el mismo aviso aunque Vercel llame dos veces a la vez: antes de mandar, cada alerta se
 * "reclama" en la base (solo si no se avisó en las últimas 12 horas). Si el mail falla, se libera y se reintenta en la
 * vuelta siguiente.
 */

type Fila = { user_id: string; id: string; datos: Alerta };
type FilaEstado = EstadoAviso & { user_id: string; alerta_id: string };

export type ResultadoRevision = { alertas: number; usuarios: number; mails: number; avisadas: number; fallidos: number; motivo?: string };

const LOTE = 1000;
const clave = (userId: string, alertaId: string) => `${userId}/${alertaId}`;

/** Todas las filas de una consulta (la API devuelve hasta 1000 por pedido). */
async function todas<T>(pedir: (desde: number, hasta: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<T[]> {
  const salida: T[] = [];
  for (let desde = 0; ; desde += LOTE) {
    const { data, error } = await pedir(desde, desde + LOTE - 1);
    if (error) throw new Error(error.message);
    salida.push(...((data ?? []) as T[]));
    if (!data || data.length < LOTE) return salida;
  }
}

/** Los usuarios con Pro vigente que no apagaron las alertas por mail. */
async function usuariosConMail(ahora: Date): Promise<Set<string>> {
  const sb = supabaseAdmin();
  const [subs, bajas] = await Promise.all([
    sb.from("suscripciones").select("user_id, origen, estado, vence, mp_preapproval_id, codigo").limit(10_000),
    sb.from("avisos_mail").select("user_id").eq("alertas", false).limit(10_000),
  ]);
  if (subs.error) throw new Error(subs.error.message);
  if (bajas.error) throw new Error(bajas.error.message);
  const noQuieren = new Set((bajas.data ?? []).map((b) => b.user_id as string));
  return new Set((subs.data ?? []).filter((s) => esPro(s as Suscripcion, ahora) && !noQuieren.has(s.user_id)).map((s) => s.user_id as string));
}

/** Lo que vence de la cartera de un usuario (igual que el vigía del sitio con la cartera de la cuenta). */
async function vencimientosDe(userId: string, hoy: FechaISO): Promise<NonNullable<FotoMercado["vencimientos"]>> {
  const sb = supabaseAdmin();
  const [activos, movs] = await Promise.all([
    sb.from("cartera_activos").select("datos").eq("user_id", userId).limit(5000),
    sb.from("cartera_movimientos").select("activo_id").eq("user_id", userId).limit(50_000),
  ]);
  if (activos.error) throw new Error(activos.error.message);
  if (movs.error) throw new Error(movs.error.message);
  const conMovs = new Set((movs.data ?? []).map((m) => m.activo_id as string));
  return (activos.data ?? [])
    .map((r) => r.datos as Activo)
    .filter((a) => a.vencimiento && conMovs.has(a.id) && a.vencimiento >= hoy)
    .map((a) => ({ nombre: a.nombre, fecha: a.vencimiento!, dias: diasEntre(hoy, a.vencimiento!) }));
}

export async function revisarAlertas(ahora = new Date()): Promise<ResultadoRevision> {
  const resultado: ResultadoRevision = { alertas: 0, usuarios: 0, mails: 0, avisadas: 0, fallidos: 0 };
  if (!envioConfigurado()) return { ...resultado, motivo: "Falta RESEND_API_KEY: no se revisa nada." };
  const sb = supabaseAdmin();

  const activas = await todas<Fila>((d, h) => sb.from("alertas").select("user_id, id, datos").eq("activa", true).order("user_id").order("id").range(d, h));
  if (activas.length === 0) return resultado;
  const [conMail, estados] = await Promise.all([
    usuariosConMail(ahora),
    todas<FilaEstado>((d, h) => sb.from("alertas_envios").select("user_id, alerta_id, firma, cumplida, clave, avisada").order("user_id").order("alerta_id").range(d, h)),
  ]);
  const filas = activas.filter((f) => conMail.has(f.user_id) && f.datos?.tipo);
  const previos = new Map(estados.map((e) => [clave(e.user_id, e.alerta_id), e]));

  // Lo guardado de alertas que ya no se revisan (pausadas, o de quien ya no tiene Pro) se borra: si vuelven, empiezan de cero.
  const revisadas = new Set(filas.map((f) => clave(f.user_id, f.id)));
  const viejos = new Map<string, string[]>();
  for (const e of estados) if (!revisadas.has(clave(e.user_id, e.alerta_id))) viejos.set(e.user_id, [...(viejos.get(e.user_id) ?? []), e.alerta_id]);
  await Promise.all([...viejos].map(([u, ids]) => sb.from("alertas_envios").delete().eq("user_id", u).in("alerta_id", ids)));

  resultado.alertas = filas.length;
  resultado.usuarios = new Set(filas.map((f) => f.user_id)).size;
  if (filas.length === 0) return resultado;

  // La foto del mercado, los precios de los activos con alerta y lo que vence de cada cartera (solo si hace falta).
  const hoy = hoyAR(ahora);
  const tickers = [...new Set(filas.flatMap((f) => (f.datos.tipo === "activo" ? [f.datos.ticker] : [])))];
  const conVencimientos = [...new Set(filas.filter((f) => f.datos.tipo === "vencimiento").map((f) => f.user_id))];
  const [foto, precios, vencimientos] = await Promise.all([
    fotoMercado(),
    tickers.length ? preciosDeActivos(tickers).catch(() => ({})) : Promise.resolve({}),
    Promise.all(conVencimientos.map((u) => vencimientosDe(u, hoy).then((v) => [u, v] as const).catch(() => [u, null] as const))),
  ]);
  const activos = Object.fromEntries(Object.values(precios).map((p) => [p.ticker, { precio: p.precio, moneda: p.moneda }]));
  const venc = new Map(vencimientos);

  const decisiones: (Decision & { fila: Fila; r: Resultado; antes: FilaEstado | undefined })[] = filas.map((fila) => {
    const v = venc.get(fila.user_id);
    // Si no se pudo leer la cartera, la alerta de vencimiento queda como estaba.
    const r: Resultado = fila.datos.tipo === "vencimiento" && !v ? { cumplida: false, actual: "Sin dato", mensaje: "", sinDato: true } : evaluar(fila.datos, { ...foto, activos, vencimientos: v ?? undefined });
    const antes = previos.get(clave(fila.user_id, fila.id));
    return { ...decidir(fila.datos, r, antes, ahora), fila, r, antes };
  });

  // Lo nuevo y lo que cambió se guarda antes de reclamar: la hora del último mail solo se borra si la alerta es otra.
  const fila = (d: (typeof decisiones)[number]) => ({ user_id: d.fila.user_id, alerta_id: d.fila.id, firma: d.estado.firma, cumplida: d.estado.cumplida, clave: d.estado.clave, revisada: ahora.toISOString() });
  const nuevas = decisiones.filter((d) => d.nueva).map((d) => ({ ...fila(d), avisada: null }));
  const cambiadas = decisiones.filter((d) => !d.nueva && (d.antes!.cumplida !== d.estado.cumplida || d.antes!.clave !== d.estado.clave)).map(fila);
  for (const lote of [nuevas, cambiadas]) {
    for (let i = 0; i < lote.length; i += LOTE) {
      const { error } = await sb.from("alertas_envios").upsert(lote.slice(i, i + LOTE), { onConflict: "user_id,alerta_id" });
      if (error) throw new Error(`alertas_envios: ${error.message}`);
    }
  }

  // Reclamar: marca la hora del mail solo si no se mandó otro en las últimas 12 horas (otra corrida pudo ganar).
  const limite = new Date(ahora.getTime() - ESPERA_ENTRE_MAILS_MS).toISOString();
  const aAvisar = decisiones.filter((d) => d.avisar);
  const reclamadas = (
    await Promise.all(
      aAvisar.map(async (d) => {
        const { data, error } = await sb
          .from("alertas_envios")
          .update({ avisada: ahora.toISOString() })
          .eq("user_id", d.fila.user_id)
          .eq("alerta_id", d.fila.id)
          .or(`avisada.is.null,avisada.lt."${limite}"`)
          .select("alerta_id");
        if (error) console.error("[alertas] reclamar:", error.message);
        return data?.length ? [d] : [];
      }),
    )
  ).flat();

  const porUsuario = new Map<string, typeof reclamadas>();
  for (const d of reclamadas) porUsuario.set(d.fila.user_id, [...(porUsuario.get(d.fila.user_id) ?? []), d]);
  const base = sitioPublico();

  for (const [userId, lista] of porUsuario) {
    try {
      const { data, error } = await sb.auth.admin.getUserById(userId);
      const email = data.user?.email;
      if (error || !email) throw new Error(`Sin mail: ${error?.message ?? "el usuario no tiene mail"}`);
      const baja = linksDeBaja(base, await tokenDeBaja(userId), "alertas");
      const mail = mailAlertas(
        lista.map((d) => ({ descripcion: describir(d.fila.datos), mensaje: d.r.mensaje })),
        baja.url,
        ahora,
      );
      const ids = lista.map((d) => d.fila.id).sort().join(",");
      await enviarMail({
        para: email,
        asunto: mail.asunto,
        html: mail.html,
        texto: mail.texto,
        baja,
        idempotencia: `alertas-${createHash("sha256").update(`${userId}|${ids}|${ahora.toISOString()}`).digest("hex").slice(0, 40)}`,
      });
      resultado.mails++;
      resultado.avisadas += lista.length;
    } catch (e) {
      console.error(`[alertas] No se pudo avisar a ${userId}:`, e instanceof Error ? e.message : e);
      resultado.fallidos++;
      // Se libera: en la vuelta siguiente la alerta vuelve a "empezar a cumplirse" y se reintenta.
      await Promise.all(
        lista.map((d) =>
          sb
            .from("alertas_envios")
            .update({ avisada: d.nueva ? null : (d.antes?.avisada ?? null), cumplida: null })
            .eq("user_id", userId)
            .eq("alerta_id", d.fila.id),
        ),
      );
    }
  }
  return resultado;
}
