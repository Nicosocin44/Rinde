import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Noticia } from "@/lib/noticias";
import { completar, redaccionAutomatica, revisar, pedidoParaClaude, SalidaClaude, SISTEMA } from "./redaccion";
import type { ContenidoInforme, Redaccion } from "./tipos";

/**
 * La llamada a Claude que escribe los textos del informe. Si no hay clave (ANTHROPIC_API_KEY), si la API falla o si lo
 * que escribe no pasa la revisión dos veces, el informe sale igual con el armado automático: nunca se frena el envío.
 *
 * Modelo: Claude Opus 5.5 con esfuerzo medio (es redacción y selección, no un problema difícil). Con respaldo del lado
 * del servidor (`fallbacks: "default"`): si el modelo declina por sus reglas de seguridad, la API reintenta sola con
 * otro modelo dentro del mismo pedido.
 */

const MODELO = "claude-opus-5-5";

type Datos = Omit<ContenidoInforme, "redaccion" | "origenTexto" | "generado">;

export async function redactar(datos: Datos, contexto: readonly string[], noticias: readonly Noticia[]): Promise<{ redaccion: Redaccion; origen: "claude" | "automatico" }> {
  const automatica = redaccionAutomatica(datos, noticias);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("[informe] Sin ANTHROPIC_API_KEY: los textos salen con el armado automático.");
    return { redaccion: automatica, origen: "automatico" };
  }
  const { texto, ids } = pedidoParaClaude(datos, contexto, noticias);
  const cliente = new Anthropic({ timeout: 5 * 60_000, maxRetries: 2 });
  const mensajes: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: "user", content: texto }];
  let mejor: ReturnType<typeof revisar> | null = null;

  for (let intento = 1; intento <= 2; intento++) {
    try {
      const respuesta = await cliente.beta.messages.parse({
        model: MODELO,
        max_tokens: 16_000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: SISTEMA,
        output_config: { effort: "medium", format: betaZodOutputFormat(SalidaClaude) },
        messages: mensajes,
      });
      const u = respuesta.usage;
      console.info(`[informe] Claude (${respuesta.model}), intento ${intento}: ${u.input_tokens} tokens de entrada, ${u.output_tokens} de salida, fin: ${respuesta.stop_reason}.`);
      if (respuesta.stop_reason === "refusal") {
        console.warn("[informe] Claude declinó el pedido:", respuesta.stop_details?.category ?? "sin categoría");
        break;
      }
      const salida = respuesta.parsed_output;
      if (!salida) {
        console.warn("[informe] La respuesta de Claude no tiene la forma pedida.", respuesta.stop_reason);
        continue;
      }
      const revision = revisar(salida, texto, ids);
      if (!mejor || revision.problemas.length < mejor.problemas.length) mejor = revision;
      if (revision.problemas.length === 0) break;
      console.warn(`[informe] La revisión encontró ${revision.problemas.length} problemas:`, revision.problemas.join(" | "));
      // Segundo intento: un pedido nuevo (no se edita la conversación anterior) con lo que salió mal la primera vez.
      mensajes[0] = { role: "user", content: `${texto}\n\nEn un intento anterior pasó esto; evitalo:\n${revision.problemas.map((p) => `- ${p}`).join("\n")}` };
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) console.error("[informe] La clave de Claude no es válida.");
      else if (e instanceof Anthropic.RateLimitError) console.error("[informe] Claude: límite de uso alcanzado.");
      else if (e instanceof Anthropic.APIError) console.error(`[informe] Claude respondió ${e.status}:`, e.message);
      else console.error("[informe] No se pudo llamar a Claude:", e);
      break;
    }
  }

  if (!mejor) return { redaccion: automatica, origen: "automatico" };
  return { redaccion: completar(mejor.redaccion, automatica), origen: "claude" };
}
