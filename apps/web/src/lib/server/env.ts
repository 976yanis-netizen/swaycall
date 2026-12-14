import "server-only";

const int = (value: string | undefined, fallback: number) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** Variables serveur. Ne jamais importer ce fichier depuis un composant client. */
export const serverEnv = {
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? "",
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  transcriptionModel: process.env.OPENAI_TRANSCRIPTION_MODEL ?? "gpt-4o-transcribe",
  transcriptionLanguage: process.env.OPENAI_TRANSCRIPTION_LANGUAGE ?? "fr",
  /** "openai" active le moteur expérimental ; toute autre valeur garde le moteur de démonstration. */
  suggestionsEngine: process.env.SUGGESTIONS_ENGINE === "openai" ? ("openai" as const) : ("demo" as const),
  suggestionsModel: process.env.OPENAI_SUGGESTIONS_MODEL ?? "gpt-5.4-mini",
  /** Assistant de l'espace client : "demo" force le moteur de démonstration, sinon OpenAI dès qu'une clé est configurée. */
  assistantEngine: process.env.ASSISTANT_ENGINE === "demo" ? ("demo" as const) : ("auto" as const),
  assistantModel: process.env.OPENAI_ASSISTANT_MODEL ?? process.env.OPENAI_SUGGESTIONS_MODEL ?? "gpt-5.4-mini",
  maxDailyAssistantMessages: int(process.env.ASSISTANT_MAX_DAILY, 200),
  /** Force le mode démo même si une clé OpenAI est configurée. */
  forceDemoTranscription: process.env.TRANSCRIPTION_FORCE_DEMO === "true",
  maxSessionMinutes: int(process.env.TRANSCRIPTION_MAX_SESSION_MINUTES, 60),
  maxDailyMinutes: int(process.env.TRANSCRIPTION_MAX_DAILY_MINUTES, 180),
  maxDailySuggestions: int(process.env.SUGGESTIONS_MAX_DAILY, 400),
  /** Identifiants d'extension autorisés à s'associer (séparés par des virgules). Vide = tous (développement). */
  allowedExtensionIds: (process.env.EXTENSION_ALLOWED_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};

export const openaiConfigured = () => serverEnv.openaiApiKey.length > 0 && !serverEnv.forceDemoTranscription;

/** Moteur réellement utilisé par l'assistant. */
export const assistantEngineId = (): "openai" | "demo" =>
  serverEnv.assistantEngine !== "demo" && serverEnv.openaiApiKey.length > 0 ? "openai" : "demo";
