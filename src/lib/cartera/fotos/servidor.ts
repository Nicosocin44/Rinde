import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { hoyAR } from "@/lib/calculos";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { instrucciones, LecturaFoto } from "./lectura";
import { FOTOS, type TipoImagen } from "./reglas";

/**
 * Lado servidor de cargar la cartera con fotos: el cupo por día (tabla fotos_uso) y la lectura con Claude. La foto va
 * en memoria a Anthropic y se descarta: no se guarda ni se escribe en los registros. Solo desde el servidor.
 */

export type Uso = { ok: true; usadas: number } | { ok: false; motivo: "cupo" | "tope_total" };

export async function usarFoto(userId: string): Promise<Uso> {
  const { data, error } = await supabaseAdmin().rpc("fotos_usar", { p_user: userId, p_dia: hoyAR(), p_tope: FOTOS.porDia, p_tope_total: FOTOS.porDiaTotal });
  if (error) throw error;
  const n = Number(data);
  if (n === -1) return { ok: false, motivo: "cupo" };
  if (n === -2) return { ok: false, motivo: "tope_total" };
  return { ok: true, usadas: n };
}

export async function devolverFoto(userId: string): Promise<void> {
  const { error } = await supabaseAdmin().rpc("fotos_devolver", { p_user: userId, p_dia: hoyAR() });
  if (error) console.error("[fotos] no se pudo devolver la foto:", error.message);
}

export async function fotosUsadas(userId: string): Promise<number> {
  const { data, error } = await supabaseAdmin().from("fotos_uso").select("fotos").eq("user_id", userId).eq("dia", hoyAR()).maybeSingle();
  if (error) throw error;
  return (data as { fotos: number } | null)?.fotos ?? 0;
}

export const quedan = (usadas: number) => Math.max(0, FOTOS.porDia - usadas);

/** Que los bytes sean de verdad la imagen que dicen ser (JPEG, PNG o WebP), sin decodificarla toda. */
export function esImagen(base64: string, tipo: TipoImagen): boolean {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return false;
  const b = Buffer.from(base64.slice(0, 24), "base64");
  if (tipo === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (tipo === "image/png") return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP";
}

export type Lectura = { estado: "ok"; lectura: LecturaFoto } | { estado: "rechazo" } | { estado: "sin_respuesta" };

/** Lee una foto. Tira si falla la API (la ruta devuelve la foto al cupo). */
export async function leerFoto(base64: string, tipo: TipoImagen, signal?: AbortSignal): Promise<Lectura> {
  const cliente = new Anthropic({ timeout: 50_000, maxRetries: 1 });
  const respuesta = await cliente.messages.parse(
    {
      model: FOTOS.modelo,
      max_tokens: FOTOS.maxTokens,
      system: instrucciones(hoyAR()),
      thinking: { type: "adaptive" },
      output_config: { effort: FOTOS.esfuerzo, format: zodOutputFormat(LecturaFoto) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: tipo, data: base64 } },
            { type: "text", text: "Leé las posiciones y las operaciones de esta captura." },
          ],
        },
      ],
    },
    { signal },
  );
  const u = respuesta.usage;
  console.info(`[fotos] ${respuesta.model}: ${u.input_tokens} tokens de entrada, ${u.output_tokens} de salida, fin: ${respuesta.stop_reason}.`);
  if (respuesta.stop_reason === "refusal") return { estado: "rechazo" };
  const lectura = respuesta.parsed_output;
  if (respuesta.stop_reason === "max_tokens" || !lectura) return { estado: "sin_respuesta" };
  return { estado: "ok", lectura };
}
