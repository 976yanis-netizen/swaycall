import "server-only";

const int = (value: string | undefined, fallback: number) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/**
 * Variables serveur. Ne jamais importer ce fichier depuis un composant client.
 * Lues à chaque accès (accesseurs) : sur Cloudflare Workers, process.env n'est
 * rempli qu'au moment de la requête, après le chargement des modules.
 */
export const serverEnv = {
  get supabaseSecretKey() {
    return process.env.SUPABASE_SECRET_KEY ?? "";
  },
  get openaiApiKey() {
    return process.env.OPENAI_API_KEY ?? "";
  },
  get transcriptionModel() {
    // Modèle « live » : texte affiché pendant que la personne parle (et non à la fin de sa phrase).
    return process.env.OPENAI_TRANSCRIPTION_MODEL ?? "gpt-live-transcribe";
  },
  get transcriptionLanguage() {
    return process.env.OPENAI_TRANSCRIPTION_LANGUAGE ?? "fr";
  },
  /** "openai" active le moteur expérimental ; toute autre valeur garde le moteur de démonstration. */
  get suggestionsEngine() {
    return process.env.SUGGESTIONS_ENGINE === "openai" ? ("openai" as const) : ("demo" as const);
  },
  get suggestionsModel() {
    return process.env.OPENAI_SUGGESTIONS_MODEL ?? "gpt-5.4-mini";
  },
  /** Assistant de l'espace client : "demo" force le moteur de démonstration, sinon OpenAI dès qu'une clé est configurée. */
  get assistantEngine() {
    return process.env.ASSISTANT_ENGINE === "demo" ? ("demo" as const) : ("auto" as const);
  },
  get assistantModel() {
    return process.env.OPENAI_ASSISTANT_MODEL ?? process.env.OPENAI_SUGGESTIONS_MODEL ?? "gpt-5.4-mini";
  },
  get maxDailyAssistantMessages() {
    return int(process.env.ASSISTANT_MAX_DAILY, 200);
  },
  /** Force le mode démo même si une clé OpenAI est configurée. */
  get forceDemoTranscription() {
    return process.env.TRANSCRIPTION_FORCE_DEMO === "true";
  },
  get maxSessionMinutes() {
    return int(process.env.TRANSCRIPTION_MAX_SESSION_MINUTES, 60);
  },
  get maxDailyMinutes() {
    return int(process.env.TRANSCRIPTION_MAX_DAILY_MINUTES, 180);
  },
  get maxDailySuggestions() {
    return int(process.env.SUGGESTIONS_MAX_DAILY, 1500);
  },
  /** Identifiants d'extension autorisés à s'associer (séparés par des virgules). Vide = tous (développement). */
  get allowedExtensionIds() {
    return (process.env.EXTENSION_ALLOWED_IDS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  },
};

export const openaiConfigured = () => serverEnv.openaiApiKey.length > 0 && !serverEnv.forceDemoTranscription;

/** Moteur réellement utilisé par l'assistant. */
export const assistantEngineId = (): "openai" | "demo" =>
  serverEnv.assistantEngine !== "demo" && serverEnv.openaiApiKey.length > 0 ? "openai" : "demo";
