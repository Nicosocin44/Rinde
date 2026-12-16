import { MEDIOS, noticiasDeFeed } from "@/lib/data/adapters/medios";
import { armarNoticias, esRutina, limpiarTexto, recortar, type Noticia, type NoticiaCruda } from "@/lib/noticias";
import { supabaseAdmin } from "@/lib/pro/servidor";

/**
 * Las noticias de la semana para el informe. Los feeds RSS traen solo los últimos uno a tres días, así que el servidor
 * las guarda cada dos horas (tabla `noticias_guardadas`) y el domingo arma la semana con todo lo guardado.
 */

/** Baja los feeds de todos los medios y guarda las noticias nuevas. Devuelve cuántas leyó. Borra las de más de 45 días. */
export async function guardarNoticias(): Promise<{ leidas: number; medios: number }> {
  const pedidos = MEDIOS.flatMap((m) => m.feeds.map((url) => noticiasDeFeed(m.id, url)));
  const resultados = await Promise.allSettled(pedidos);
  const crudas = resultados.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const filas = [
    ...new Map(
      crudas
        .map((c) => ({ url: c.url, medio_id: c.medioId, titulo: limpiarTexto(c.titulo), resumen: recortar(limpiarTexto(c.resumen), 400), fecha: c.fecha }))
        .filter((f) => f.url && f.titulo && Number.isFinite(Date.parse(f.fecha)))
        .map((f) => [f.url, f]),
    ).values(),
  ];
  const sb = supabaseAdmin();
  if (filas.length) {
    const { error } = await sb.from("noticias_guardadas").upsert(filas, { onConflict: "url", ignoreDuplicates: true });
    if (error) throw new Error(`No se pudieron guardar las noticias: ${error.message}`);
  }
  await sb.from("noticias_guardadas").delete().lt("fecha", new Date(Date.now() - 45 * 86_400_000).toISOString());
  return { leidas: filas.length, medios: resultados.filter((r) => r.status === "fulfilled").length };
}

/** Las noticias guardadas desde una fecha, agrupadas (la misma noticia en varios medios va junta) y sin las de rutina. */
export async function noticiasDesde(desde: string, ahora = new Date()): Promise<Noticia[]> {
  const { data, error } = await supabaseAdmin()
    .from("noticias_guardadas")
    .select("url, medio_id, titulo, resumen, fecha")
    .gte("fecha", desde)
    .lte("fecha", ahora.toISOString())
    .order("fecha", { ascending: false })
    .limit(3000);
  if (error) throw new Error(`No se pudieron leer las noticias: ${error.message}`);
  const crudas: NoticiaCruda[] = (data ?? []).map((f) => ({ medioId: f.medio_id, titulo: f.titulo, resumen: f.resumen, url: f.url, fecha: new Date(f.fecha).toISOString() }));
  const horas = Math.ceil((ahora.getTime() - Date.parse(desde)) / 3_600_000) + 1;
  return armarNoticias(crudas, { ahora, horas, maximo: 600 }).filter((n) => !esRutina(n.titulo));
}

/** Las más relevantes para pasarle a Claude: primero las que cubren más medios, después las más nuevas. */
export function candidatas(noticias: readonly Noticia[], maximo = 90): Noticia[] {
  return [...noticias]
    .sort((a, b) => b.relevancia - a.relevancia || b.fecha.localeCompare(a.fecha))
    .slice(0, maximo)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export const nombreMedio = (id: string) => MEDIOS.find((m) => m.id === id)?.nombre ?? id;
