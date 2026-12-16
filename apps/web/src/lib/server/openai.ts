import "server-only";
import { serverEnv } from "@/lib/server/env";

// Surcharge possible pour un proxy ou un serveur de test local.
const OPENAI_URL = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";

/** Les modèles "live" n'acceptent pas la détection de tour côté serveur : le client valide les tours. */
export const clientCommitModels = new Set(["gpt-live-transcribe", "gpt-realtime-whisper"]);

/**
 * Crée une clé éphémère OpenAI pour une session de transcription en temps réel.
 * La clé permanente reste sur le serveur ; la clé éphémère expire rapidement.
 */
export async function createTranscriptionClientSecret(source: "user" | "prospect") {
  const model = serverEnv.transcriptionModel;
  const clientCommit = clientCommitModels.has(model);
  const language = serverEnv.transcriptionLanguage;
  const transcription: Record<string, unknown> = { model };
  if (model === "gpt-live-transcribe" || model === "gpt-transcribe") transcription.languages = [language];
  else transcription.language = language;
  // Texte renvoyé au fil de la parole, avec le moins de retard possible.
  if (model === "gpt-live-transcribe") transcription.delay = "low";

  const res = await fetch(`${OPENAI_URL}/realtime/client_secrets`, {
    method: "POST",
    headers: { Authorization: `Bearer ${serverEnv.openaiApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      expires_after: { anchor: "created_at", seconds: 600 },
      session: {
        type: "transcription",
        audio: {
          input: {
            format: { type: "audio/pcm", rate: 24000 },
            transcription,
            // Micro du commercial : proche ; audio de l'onglet : déjà mixé par la visio.
            noise_reduction: source === "user" ? { type: "near_field" } : null,
            // Pause courte (450 ms) : des segments plus courts, affichés plus vite.
            turn_detection: clientCommit ? null : { type: "server_vad", threshold: 0.5, prefix_padding_ms: 300, silence_duration_ms: 450 },
          },
        },
      },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    // On ne renvoie jamais le corps d'erreur au client (peut contenir des détails de compte).
    throw new Error(`openai_client_secret_${res.status}`);
  }
  const data = (await res.json()) as { value: string; expires_at: number };
  return { value: data.value, expiresAt: data.expires_at, model, language, clientCommit };
}

/** Appel générique à l'API Responses avec sortie JSON structurée. */
export async function createStructuredResponse<T>(input: {
  instructions: string;
  input: string;
  schemaName: string;
  schema: Record<string, unknown>;
  maxOutputTokens?: number;
  model?: string;
  timeoutMs?: number;
  reasoningEffort?: "none" | "low" | "medium";
  /** Regroupe les requêtes d'un même appel pour profiter du cache de préfixe d'OpenAI. */
  promptCacheKey?: string;
}): Promise<T> {
  const res = await fetch(`${OPENAI_URL}/responses`, {
    method: "POST",
    headers: { Authorization: `Bearer ${serverEnv.openaiApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model ?? serverEnv.suggestionsModel,
      instructions: input.instructions,
      input: input.input,
      max_output_tokens: input.maxOutputTokens ?? 600,
      store: false,
      ...(input.promptCacheKey ? { prompt_cache_key: input.promptCacheKey } : {}),
      reasoning: { effort: input.reasoningEffort ?? "low" },
      text: { format: { type: "json_schema", name: input.schemaName, schema: input.schema, strict: true } },
    }),
    signal: AbortSignal.timeout(input.timeoutMs ?? 12_000),
  });
  if (!res.ok) throw new Error(`openai_responses_${res.status}`);
  const data = (await res.json()) as { output_text?: string; output?: { type: string; content?: { type: string; text?: string }[] }[] };
  const text =
    data.output_text ??
    data.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text")?.text ??
    "";
  return JSON.parse(text) as T;
}
