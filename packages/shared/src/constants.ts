/** Libellés et options partagés. Toute l'interface est en français, au tutoiement. */

export const ACTIVITY_TYPES = [
  { value: "agency", label: "Agence" },
  { value: "coaching", label: "Coaching" },
  { value: "consulting", label: "Consulting" },
  { value: "freelance", label: "Freelance" },
  { value: "closing", label: "Closing" },
  { value: "other", label: "Autre" },
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number]["value"];

export const MAIN_GOALS = [
  { value: "objections", label: "Mieux répondre aux objections" },
  { value: "closing", label: "Conclure plus de ventes" },
  { value: "discovery", label: "Mieux mener mes découvertes" },
  { value: "confidence", label: "Gagner en assurance en rendez-vous" },
  { value: "coaching", label: "Progresser grâce à l'analyse de mes appels" },
  { value: "other", label: "Autre chose" },
] as const;

export const MEETING_TYPES = [
  { value: "discovery", label: "Découverte" },
  { value: "demo", label: "Démonstration" },
  { value: "closing", label: "Closing" },
  { value: "negotiation", label: "Négociation" },
  { value: "follow_up", label: "Suivi" },
  { value: "other", label: "Autre" },
] as const;
export type MeetingType = (typeof MEETING_TYPES)[number]["value"];

export const TONES = [
  { value: "direct", label: "Direct et professionnel" },
  { value: "warm", label: "Chaleureux et bienveillant" },
  { value: "consultative", label: "Consultatif et pédagogue" },
  { value: "energetic", label: "Énergique et enthousiaste" },
  { value: "premium", label: "Sobre et haut de gamme" },
] as const;

/** Préférences de comportement d'un profil de copilote (stockées en JSON, extensibles). */
export const COPILOT_BEHAVIORS = [
  { key: "open_questions", label: "Privilégier les questions ouvertes" },
  { key: "dig_objections", label: "Creuser la vraie objection avant de répondre" },
  { key: "short_suggestions", label: "Suggestions très courtes" },
  { key: "highlight_buying_signals", label: "Signaler les signaux d'achat" },
  { key: "track_key_info", label: "Retenir les informations importantes" },
  { key: "no_discount", label: "Ne jamais proposer de remise sans mon accord" },
] as const;
export type CopilotBehaviorKey = (typeof COPILOT_BEHAVIORS)[number]["key"];

export const COPILOT_TEMPLATES = [
  {
    key: "closing",
    name: "Copilote de closing",
    description: "T'aide à lever les derniers freins et à conclure.",
    meeting_type: "closing",
    main_goal: "Obtenir une décision claire en fin de rendez-vous.",
    tone: "direct",
    behavior: { dig_objections: true, highlight_buying_signals: true, no_discount: true },
    instructions: ["Ne propose jamais de réduction sans mon autorisation."],
  },
  {
    key: "discovery",
    name: "Copilote de découverte",
    description: "T'aide à comprendre le contexte, les enjeux et les priorités du prospect.",
    meeting_type: "discovery",
    main_goal: "Qualifier le besoin et identifier les enjeux réels.",
    tone: "consultative",
    behavior: { open_questions: true, track_key_info: true },
    instructions: ["Privilégie les questions ouvertes."],
  },
  {
    key: "negotiation",
    name: "Copilote de négociation",
    description: "T'aide à défendre ta valeur sans céder trop vite.",
    meeting_type: "negotiation",
    main_goal: "Préserver la valeur de l'offre tout en trouvant un accord.",
    tone: "premium",
    behavior: { dig_objections: true, no_discount: true },
    instructions: ["Aide-moi à comprendre les véritables objections du prospect avant de répondre."],
  },
  {
    key: "demo",
    name: "Copilote de démonstration",
    description: "T'aide à relier chaque fonctionnalité aux enjeux du prospect.",
    meeting_type: "demo",
    main_goal: "Montrer la valeur concrète de l'offre pour ce prospect.",
    tone: "energetic",
    behavior: { highlight_buying_signals: true, track_key_info: true },
    instructions: [],
  },
  {
    key: "custom",
    name: "Copilote personnalisé",
    description: "Un profil vierge à configurer selon tes besoins.",
    meeting_type: "other",
    main_goal: "",
    tone: "direct",
    behavior: {},
    instructions: [],
  },
] as const;

export const INSTRUCTION_EXAMPLES = [
  "Ne propose jamais de réduction sans mon autorisation.",
  "Privilégie les questions ouvertes.",
  "Utilise un ton direct et professionnel.",
  "Ne fais aucune promesse concernant des résultats que je ne peux pas garantir.",
  "Aide-moi à comprendre les véritables objections du prospect avant de répondre.",
];

export const KNOWLEDGE_KINDS = [
  { value: "text", label: "Texte libre", textual: true },
  { value: "note", label: "Note commerciale", textual: true },
  { value: "script", label: "Script de vente", textual: true },
  { value: "objection", label: "Objection et réponse", textual: true },
  { value: "company", label: "Présentation d'entreprise", textual: true },
  { value: "service", label: "Description de prestation", textual: true },
  { value: "case_study", label: "Étude de cas", textual: true },
  { value: "testimonial", label: "Témoignage", textual: true },
  { value: "file", label: "Document", textual: false },
  { value: "url", label: "Lien vers un site", textual: false },
] as const;
export type KnowledgeKind = (typeof KNOWLEDGE_KINDS)[number]["value"];

export const KNOWLEDGE_STATUS_LABELS: Record<string, { label: string; hint: string }> = {
  saved: { label: "Enregistrée", hint: "La source est enregistrée. Son contenu n'a pas encore été traité par l'IA." },
  pending: { label: "En attente", hint: "La source attend d'être traitée par l'IA." },
  processing: { label: "En cours de traitement", hint: "Le contenu est en cours d'analyse." },
  processed: { label: "Traitée par l'IA", hint: "Le contenu est exploitable par ton copilote." },
  error: { label: "Erreur", hint: "Le traitement a échoué." },
};

export const KNOWLEDGE_ALLOWED_MIME = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;
export const KNOWLEDGE_MAX_FILE_BYTES = 20 * 1024 * 1024;

export const CALL_STATUS_LABELS: Record<string, string> = {
  live: "En cours",
  completed: "Terminé",
  interrupted: "Interrompu",
  failed: "Échec",
};

/** `short` : libellé de contexte discret, affiché au-dessus de la réplique pendant l'appel. */
export const SUGGESTION_KINDS = {
  reply: { label: "Réponse suggérée", short: "Réponse" },
  objection: { label: "Objection détectée", short: "Objection" },
  question: { label: "Question à poser", short: "Découverte" },
  key_info: { label: "Information importante", short: "Info clé" },
  buying_signal: { label: "Signal d'achat", short: "Signal d'intérêt" },
  opportunity: { label: "Opportunité", short: "Opportunité" },
} as const;
export type SuggestionKind = keyof typeof SUGGESTION_KINDS;

export const AUDIO_SOURCE_LABELS = { user: "Toi", prospect: "Prospect" } as const;

/** Version de l'écran d'information sur le consentement, tracée sur chaque appel. */
export const CONSENT_NOTICE_VERSION = "2026-12-provisional-1";

/** Intitulé d'un rendez-vous selon son type, pour l'affichage (« Rendez-vous découverte »). */
export const MEETING_TYPE_TITLES: Record<string, string> = {
  discovery: "Rendez-vous découverte",
  demo: "Démonstration",
  closing: "Rendez-vous de closing",
  negotiation: "Négociation",
  follow_up: "Rendez-vous de suivi",
};

/**
 * Résultat commercial d'un rendez-vous, saisi par l'utilisateur.
 * Seuls `won` et `lost` sont des issues conclues : `in_progress` et `follow_up` restent ouvertes
 * et ne comptent jamais comme des ventes perdues dans le taux de closing.
 */
export const CALL_OUTCOMES = [
  { value: "won", label: "Contrat signé", short: "Signé" },
  { value: "in_progress", label: "Opportunité en cours", short: "En cours" },
  { value: "follow_up", label: "Relance prévue", short: "Relance" },
  { value: "lost", label: "Opportunité perdue", short: "Perdu" },
] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number]["value"];

/** Fuseau utilisé pour saisir et afficher les rendez-vous tant que le profil n'en porte pas. */
export const DEFAULT_TIME_ZONE = "Europe/Paris";
