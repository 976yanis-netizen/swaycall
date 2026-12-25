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
  get elevenlabsApiKey() {
    // Espaces ou retour à la ligne collés avec la clé : ElevenLabs la refuserait (401).
    return (process.env.ELEVENLABS_API_KEY ?? "").trim();
  },
  /**
   * Fournisseur de transcription en direct. Par défaut ElevenLabs (texte final en ~80 ms) dès que sa clé
   * est configurée, sinon OpenAI. TRANSCRIPTION_PROVIDER=openai force le repli.
   */
  get transcriptionProvider(): "elevenlabs" | "openai" | null {
    const wanted = process.env.TRANSCRIPTION_PROVIDER;
    const hasEleven = (process.env.ELEVENLABS_API_KEY ?? "").length > 0;
    const hasOpenai = (process.env.OPENAI_API_KEY ?? "").length > 0;
    if (wanted === "openai") return hasOpenai ? "openai" : hasEleven ? "elevenlabs" : null;
    return hasEleven ? "elevenlabs" : hasOpenai ? "openai" : null;
  },
  get elevenlabsModel() {
    return process.env.ELEVENLABS_STT_MODEL ?? "scribe_v3_live";
  },
  /** Modèle qui tient la mémoire de l'appel à jour (résumé structuré, en arrière-plan, sans attente côté vendeur). */
  get memoryModel() {
    return process.env.OPENAI_MEMORY_MODEL ?? process.env.OPENAI_SUGGESTIONS_MODEL ?? "gpt-5.4-mini";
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
    return int(process.env.SUGGESTIONS_MAX_DAILY, 4000);
  },
  /** Modèle des outils gratuits du site public. */
  get freeToolsModel() {
    return process.env.OPENAI_TOOLS_MODEL ?? process.env.OPENAI_SUGGESTIONS_MODEL ?? "gpt-5.4-mini";
  },
  /** Générations IA par visiteur (adresse IP) et par jour sur les outils gratuits. */
  get freeToolsMaxPerIp() {
    return int(process.env.FREE_TOOLS_MAX_PER_IP_DAILY, 15);
  },
  /** Plafond global quotidien des outils gratuits, pour borner le coût. */
  get freeToolsMaxDaily() {
    return int(process.env.FREE_TOOLS_MAX_DAILY, 1000);
  },
  /** Clé API Resend pour les liens de connexion Rewards (secret Cloudflare). Vide en local : le lien est affiché dans la console. */
  get resendApiKey() {
    return (process.env.RESEND_API_KEY ?? "").trim();
  },
  /** Boîte réellement lue : les inscrits sont invités à répondre à leur premier e-mail. */
  get contactEmail() {
    return process.env.CONTACT_EMAIL ?? "teamswaycall@gmail.com";
  },
  get rewardsEmailFrom() {
    return process.env.REWARDS_EMAIL_FROM ?? "SwayCall <bonjour@swaycall.fr>";
  },
  /** Sel des empreintes anti-fraude (IP, appareil). Par défaut dérivé de la clé secrète Supabase. */
  get rewardsHashSalt() {
    return process.env.REWARDS_HASH_SALT || process.env.SUPABASE_SECRET_KEY || "";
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

/** Une transcription réelle est possible (ElevenLabs ou OpenAI) et n'est pas forcée en démo. */
export const realTranscriptionConfigured = () => serverEnv.transcriptionProvider !== null && !serverEnv.forceDemoTranscription;

/** Moteur réellement utilisé par l'assistant. */
export const assistantEngineId = (): "openai" | "demo" =>
  serverEnv.assistantEngine !== "demo" && serverEnv.openaiApiKey.length > 0 ? "openai" : "demo";
