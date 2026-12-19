import { hoyAR } from "@/lib/calculos";
import { supabaseAdmin } from "@/lib/pro/servidor";
import { RINDECITO } from "./reglas";

/** El cupo de preguntas por día (hora de Argentina), en la tabla rindecito_uso. Solo desde el servidor. */

export type Uso = { ok: true; usadas: number } | { ok: false; motivo: "cupo" | "tope_total" };

export async function usarPregunta(userId: string): Promise<Uso> {
  const { data, error } = await supabaseAdmin().rpc("rindecito_usar", {
    p_user: userId,
    p_dia: hoyAR(),
    p_tope: RINDECITO.preguntasPorDia,
    p_tope_total: RINDECITO.preguntasPorDiaTotal,
  });
  if (error) throw error;
  const n = Number(data);
  if (n === -1) return { ok: false, motivo: "cupo" };
  if (n === -2) return { ok: false, motivo: "tope_total" };
  return { ok: true, usadas: n };
}

export async function devolverPregunta(userId: string): Promise<void> {
  const { error } = await supabaseAdmin().rpc("rindecito_devolver", { p_user: userId, p_dia: hoyAR() });
  if (error) console.error("[rindecito] no se pudo devolver la pregunta:", error.message);
}

export async function preguntasUsadas(userId: string): Promise<number> {
  const { data, error } = await supabaseAdmin().from("rindecito_uso").select("preguntas").eq("user_id", userId).eq("dia", hoyAR()).maybeSingle();
  if (error) throw error;
  return (data as { preguntas: number } | null)?.preguntas ?? 0;
}

export const quedan = (usadas: number) => Math.max(0, RINDECITO.preguntasPorDia - usadas);
