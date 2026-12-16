import { sumarDias, type FechaISO } from "@/lib/calculos";
import { cargarNoticias } from "@/lib/data/servicios/noticias";
import type { Noticia } from "@/lib/noticias";
import { esPro, type Suscripcion } from "@/lib/pro/estado";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { periodoDe } from "./calculos";
import { carteraDelUsuario } from "./cartera";
import { redactar } from "./claude";
import { datosDeLaSemana } from "./datos";
import { enviarMail } from "./envio";
import { fechaNumerica } from "./fechas";
import { mailInforme, sitioPublico } from "./mail";
import { candidatas, guardarNoticias, noticiasDesde } from "./noticias";
import { abrirImpresora, cargarFuentes } from "./pdf";
import { htmlInforme } from "./plantilla";
import type { CarteraInforme, ContenidoInforme } from "./tipos";

/**
 * El informe semanal de punta a punta. Los domingos (hora argentina):
 * - 9:00, `prepararInforme`: números de la semana, noticias y textos de Claude → tabla `informes`;
 * - 10:00, `enviarInformes`: un PDF por usuario Pro (con su cartera) y el mail con el PDF adjunto;
 * - 10:30, `enviarInformes` otra vez: solo a quien le haya fallado (cada envío queda anotado en `informe_envios`).
 */

async function noticiasDeLaSemana(lunes: FechaISO): Promise<Noticia[]> {
  // Desde el sábado anterior: las del fin de semana también cuentan para la semana que arranca.
  const desde = new Date(`${sumarDias(lunes, -2)}T00:00:00-03:00`).toISOString();
  const guardadas = await noticiasDesde(desde).catch((e) => {
    console.error("[informe] No se pudieron leer las noticias guardadas:", e instanceof Error ? e.message : e);
    return [] as Noticia[];
  });
  if (guardadas.length >= 10) return guardadas;
  // Las primeras semanas (o si la base falla): las que están hoy en los feeds.
  const hoy = await cargarNoticias();
  return hoy.ok ? [...guardadas, ...hoy.data.noticias] : guardadas;
}

/** Arma el informe de la semana de `ref` y lo guarda. `ref`: el domingo en que sale (o el día en que se prueba). */
export async function prepararInforme(ref: FechaISO, { guardar = true }: { guardar?: boolean } = {}): Promise<ContenidoInforme> {
  const periodo = periodoDe(ref);
  await guardarNoticias().catch((e) => console.error("[informe] No se pudieron guardar las noticias:", e instanceof Error ? e.message : e));
  const [{ contexto, ...datos }, noticias] = await Promise.all([datosDeLaSemana(periodo), noticiasDeLaSemana(periodo.lunes)]);
  const { redaccion, origen } = await redactar(datos, contexto, candidatas(noticias));
  const contenido: ContenidoInforme = { ...datos, generado: new Date().toISOString(), redaccion, origenTexto: origen };
  if (guardar) {
    const { error } = await supabaseAdmin().from("informes").upsert({ semana: contenido.semana, contenido, creado: contenido.generado }, { onConflict: "semana" });
    if (error) throw new Error(`No se pudo guardar el informe: ${error.message}`);
  }
  console.info(`[informe] Semana ${contenido.semana}: ${contenido.cifras.length} cifras, ${contenido.ranking.length} filas, ${contenido.redaccion.noticias.length} noticias, textos: ${origen}.`);
  return contenido;
}

/** El informe guardado de la semana, si está completo; si no (falló a las 9 o es viejo), se arma ahora. */
export async function informeDeLaSemana(ref: FechaISO): Promise<ContenidoInforme> {
  const periodo = periodoDe(ref);
  const { data } = await supabaseAdmin().from("informes").select("contenido").eq("semana", periodo.semana).maybeSingle();
  const guardado = data?.contenido as ContenidoInforme | undefined;
  if (guardado?.version === 1 && guardado.hasta === periodo.hasta) return guardado;
  return prepararInforme(ref);
}

export type Destinatario = { id: string | null; email: string };

/** Los usuarios con Pro vigente que no se dieron de baja del informe. */
export async function destinatariosPro(ahora = new Date()): Promise<Destinatario[]> {
  const sb = supabaseAdmin();
  const [subs, bajas] = await Promise.all([
    sb.from("suscripciones").select("user_id, origen, estado, vence, mp_preapproval_id, codigo").limit(10_000),
    sb.from("avisos_mail").select("user_id").eq("informe", false).limit(10_000),
  ]);
  if (subs.error) throw new Error(subs.error.message);
  if (bajas.error) throw new Error(bajas.error.message);
  const noQuieren = new Set((bajas.data ?? []).map((b) => b.user_id as string));
  const ids = (subs.data ?? []).filter((s) => esPro(s as Suscripcion, ahora) && !noQuieren.has(s.user_id)).map((s) => s.user_id as string);
  const usuarios = await Promise.all(ids.map((id) => sb.auth.admin.getUserById(id)));
  return usuarios.flatMap((u, i) => (u.data.user?.email ? [{ id: ids[i]!, email: u.data.user.email }] : []));
}

/** Anota que se está por mandar el informe a un usuario. false si ya se mandó (o se está mandando en otra corrida). */
async function reclamar(semana: FechaISO, userId: string): Promise<boolean> {
  const sb = supabaseAdmin();
  const nuevo = await sb.from("informe_envios").upsert({ semana, user_id: userId, estado: "enviando" }, { onConflict: "semana,user_id", ignoreDuplicates: true }).select("user_id");
  if (nuevo.error) throw new Error(nuevo.error.message);
  if (nuevo.data?.length) return true;
  // Ya había fila: se vuelve a intentar si falló o si quedó "enviando" hace rato (la corrida anterior se cortó).
  const hace15 = new Date(Date.now() - 15 * 60_000).toISOString();
  const viejo = await sb
    .from("informe_envios")
    .update({ estado: "enviando", error: null, actualizado: new Date().toISOString() })
    .eq("semana", semana)
    .eq("user_id", userId)
    .or(`estado.eq.error,and(estado.eq.enviando,actualizado.lt."${hace15}")`)
    .select("user_id");
  if (viejo.error) throw new Error(viejo.error.message);
  return Boolean(viejo.data?.length);
}

async function anotar(semana: FechaISO, userId: string, cambios: { estado: "enviado" | "error"; mail_id?: string; error?: string }) {
  await supabaseAdmin()
    .from("informe_envios")
    .update({ ...cambios, actualizado: new Date().toISOString() })
    .eq("semana", semana)
    .eq("user_id", userId);
}

/** El token del link "Dejar de recibirlo" de un usuario (crea su fila de avisos si no la tenía). */
export async function tokenDeBaja(userId: string): Promise<string> {
  const sb = supabaseAdmin();
  await sb.from("avisos_mail").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  const { data, error } = await sb.from("avisos_mail").select("token").eq("user_id", userId).single();
  if (error || !data) throw new Error(`Sin token de baja: ${error?.message ?? "no hay fila"}`);
  return data.token as string;
}

export type Resultado = { semana: FechaISO; enviados: number; salteados: number; fallidos: string[]; textos: ContenidoInforme["origenTexto"] };

/**
 * Manda el informe a todos los usuarios Pro (o solo a `prueba`, sin anotar nada: para probar con un mail propio).
 * Cada usuario va por separado: si uno falla, se anota y se sigue con el siguiente.
 */
export async function enviarInformes(ref: FechaISO, { prueba }: { prueba?: string } = {}): Promise<Resultado> {
  const contenido = prueba ? await prepararInforme(ref, { guardar: false }) : await informeDeLaSemana(ref);
  const destinatarios = prueba ? [await destinatarioDePrueba(prueba)] : await destinatariosPro();
  const resultado: Resultado = { semana: contenido.semana, enviados: 0, salteados: 0, fallidos: [], textos: contenido.origenTexto };
  if (!destinatarios.length) return resultado;

  const [fuentes, impresora] = await Promise.all([cargarFuentes(), abrirImpresora()]);
  const base = sitioPublico();
  try {
    for (const d of destinatarios) {
      if (!prueba && d.id && !(await reclamar(contenido.semana, d.id))) {
        resultado.salteados++;
        continue;
      }
      try {
        let cartera: CarteraInforme = null;
        if (d.id) cartera = await carteraDelUsuario(d.id, contenido).catch((e) => (console.error("[informe] cartera:", e instanceof Error ? e.message : e), null));
        const pdf = await impresora.pdf(htmlInforme(contenido, cartera, fuentes));
        const token = d.id ? await tokenDeBaja(d.id) : null;
        const baja = token ? { url: `${base}/mail/baja?t=${token}`, post: `${base}/api/mail/baja?t=${token}` } : undefined;
        const mail = mailInforme(contenido, baja?.url ?? base);
        const id = await enviarMail({
          para: d.email,
          asunto: prueba ? `[Prueba] ${mail.asunto}` : mail.asunto,
          html: mail.html,
          texto: mail.texto,
          adjuntos: [{ nombre: `Rinde - Informe semanal - ${fechaNumerica(contenido.semana).replace(/\//g, "-")}.pdf`, contenido: pdf }],
          baja,
          idempotencia: prueba || !d.id ? undefined : `informe-${contenido.semana}-${d.id}`,
        });
        if (!prueba && d.id) await anotar(contenido.semana, d.id, { estado: "enviado", mail_id: id });
        resultado.enviados++;
      } catch (e) {
        const mensaje = e instanceof Error ? e.message : String(e);
        console.error(`[informe] No se pudo mandar a ${d.id ?? "prueba"}:`, mensaje);
        if (!prueba && d.id) await anotar(contenido.semana, d.id, { estado: "error", error: mensaje.slice(0, 500) });
        resultado.fallidos.push(d.id ?? "prueba");
      }
    }
  } finally {
    await impresora.cerrar();
  }
  return resultado;
}

/** Para las pruebas: si el mail es de un usuario, con su cartera; si no, sin cartera. */
async function destinatarioDePrueba(email: string): Promise<Destinatario> {
  const sb = supabaseAdmin();
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data, error } = await sb.auth.admin.listUsers({ page: pagina, perPage: 1000 });
    if (error) break;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) return { id: u.id, email };
    if (data.users.length < 1000) break;
  }
  return { id: null, email };
}
