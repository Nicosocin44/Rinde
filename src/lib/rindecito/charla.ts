import Anthropic from "@anthropic-ai/sdk";
import type { MetaContada } from "@/lib/metas/contada";
import { ESQUEMAS, HERRAMIENTAS, esHerramienta } from "./herramientas";
import { EN_METAS, RINDECITO, instrucciones } from "./reglas";
import { ejecutar, fotoDelDia } from "./servidor";

/**
 * La charla con Claude Haiku 5.5: las instrucciones fijas y la foto del día van en `system` (con caché), las preguntas
 * y respuestas anteriores como mensajes de texto, y las herramientas se corren acá, en un bucle manual con streaming.
 */

export type Turno = { rol: "usuario" | "rindecito"; texto: string };

export type Eventos = {
  /** Un pedazo de texto nuevo de la respuesta. */
  texto: (t: string) => void;
  /** Se descartan los últimos `n` caracteres mandados (una vuelta que falló y se vuelve a pedir). */
  descartar: (n: number) => void;
};

export type Respuesta =
  | { estado: "ok"; texto: string }
  /** Solo desde Metas: entendió la meta. La cuenta y el guardado siguen en la página, así que no hace falta que escriba. */
  | { estado: "meta"; meta: MetaContada }
  /** El modelo declinó por sus reglas de seguridad: se muestra un texto fijo. */
  | { estado: "rechazo" }
  /** No llegó a una respuesta (se cortó, o no escribió nada): se devuelve la pregunta. */
  | { estado: "sin_respuesta" };

const REINTENTOS_JSON = 2;

export async function responder(turnos: Turno[], eventos: Eventos, { signal, enMetas = false }: { signal?: AbortSignal; /** La pregunta llega de "Contale tu meta". */ enMetas?: boolean } = {}): Promise<Respuesta> {
  const cliente = new Anthropic({ timeout: 45_000, maxRetries: 1 });
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: instrucciones(), cache_control: { type: "ephemeral" } },
    { type: "text", text: await fotoDelDia(), cache_control: { type: "ephemeral" } },
    ...(enMetas ? [{ type: "text" as const, text: EN_METAS }] : []),
  ];
  const messages: Anthropic.MessageParam[] = turnos.map((t) => ({ role: t.rol === "usuario" ? "user" : "assistant", content: t.texto }));

  let escrito = "";
  let erroresJson = 0;
  for (let vuelta = 0; vuelta < RINDECITO.vueltasMaximas; ) {
    let enEstaVuelta = "";
    let mensaje: Anthropic.Message;
    try {
      const stream = cliente.messages.stream(
        {
          model: RINDECITO.modelo,
          max_tokens: RINDECITO.maxTokens,
          system,
          tools: HERRAMIENTAS,
          thinking: { type: "adaptive" },
          output_config: { effort: RINDECITO.esfuerzo },
          messages,
        },
        { signal },
      );
      stream.on("text", (t) => {
        // Entre una vuelta y otra, un salto de párrafo para que no se peguen los textos.
        const pedazo = enEstaVuelta === "" && escrito !== "" && !/\s$/.test(escrito) ? `\n\n${t}` : t;
        enEstaVuelta += pedazo;
        escrito += pedazo;
        eventos.texto(pedazo);
      });
      mensaje = await stream.finalMessage();
      // El SDK arma la entrada de cada herramienta recién al leerla: si el JSON vino roto, falla acá, adentro del try.
      for (const b of mensaje.content) if (b.type === "tool_use") void b.input;
    } catch (e) {
      if (e instanceof Anthropic.APIError || ++erroresJson > REINTENTOS_JSON) throw e;
      escrito = escrito.slice(0, escrito.length - enEstaVuelta.length);
      eventos.descartar(enEstaVuelta.length);
      continue;
    }
    vuelta++;
    registrarUso(mensaje.usage);

    if (mensaje.stop_reason === "refusal") return { estado: "rechazo" };
    const herramientas = mensaje.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (mensaje.stop_reason === "max_tokens" && herramientas.length > 0) return { estado: "sin_respuesta" };
    if (mensaje.stop_reason !== "tool_use" || herramientas.length === 0) break;

    // El turno entero vuelve como llegó (con sus bloques de pensamiento), y después los resultados.
    messages.push({ role: "assistant", content: mensaje.content });
    const resultados: Anthropic.ToolResultBlockParam[] = [];
    for (const h of herramientas) {
      const valido = esHerramienta(h.name) ? ESQUEMAS[h.name].safeParse(h.input) : null;
      if (!valido?.success) {
        resultados.push({ type: "tool_result", tool_use_id: h.id, is_error: true, content: JSON.stringify({ INVALID_JSON: JSON.stringify(h.input) }) });
        continue;
      }
      const r = await ejecutar(h.name as keyof typeof ESQUEMAS, valido.data);
      if (enMetas && r.meta) return { estado: "meta", meta: r.meta };
      resultados.push({ type: "tool_result", tool_use_id: h.id, content: r.texto, ...(r.error ? { is_error: true } : {}) });
    }
    messages.push({ role: "user", content: resultados });
  }

  const texto = escrito.trim();
  return texto ? { estado: "ok", texto } : { estado: "sin_respuesta" };
}

/** Para seguir el gasto en los logs de Vercel: solo tokens, nunca lo que preguntó la persona. */
function registrarUso(u: Anthropic.Usage) {
  console.info(`[rindecito] tokens entrada=${u.input_tokens} cache_leida=${u.cache_read_input_tokens ?? 0} cache_escrita=${u.cache_creation_input_tokens ?? 0} salida=${u.output_tokens}`);
}
