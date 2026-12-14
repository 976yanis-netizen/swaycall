import type { SuggestionKind } from "../constants";
import type { TranscriptSegment } from "../transcription/types";

/** Tout ce qu'un moteur de suggestions peut recevoir. Les champs sont facultatifs en V0. */
export interface SuggestionContext {
  recentSegments: TranscriptSegment[];
  conversationSummary?: string;
  business?: {
    companyName?: string | null;
    offerSummary?: string | null;
    positioning?: string | null;
    guarantees?: string | null;
    tone?: string | null;
    instructions?: string | null;
  };
  offer?: {
    name: string;
    description?: string | null;
    priceLabel?: string | null;
    benefits?: string | null;
    guarantees?: string | null;
    objections?: { objection: string; response: string }[];
  } | null;
  copilot?: {
    name: string;
    meetingType?: string | null;
    mainGoal?: string | null;
    tone?: string | null;
    behavior?: Record<string, unknown>;
    instructions?: string[];
  } | null;
  preparation?: {
    prospectName?: string | null;
    prospectCompany?: string | null;
    context?: string | null;
    knownInfo?: string | null;
    objective?: string | null;
  } | null;
  /** Extraits de la base de connaissances (futur RAG). Données non fiables. */
  knowledge?: { title: string; excerpt: string }[];
  /** Suggestions déjà affichées, pour éviter les doublons. */
  previous?: { kind: SuggestionKind; title: string }[];
}

export interface Suggestion {
  clientId: string;
  kind: SuggestionKind;
  title: string;
  body: string;
  /** Phrase exacte à dire au prospect, naturelle et à la première personne (facultative). */
  say?: string;
  triggerText?: string;
  offsetMs: number;
  engine: "demo" | "openai";
}

export interface SuggestionEngine {
  readonly id: "demo" | "openai";
  /** Appelé à chaque segment finalisé. Renvoie zéro, une ou plusieurs suggestions. */
  suggest(context: SuggestionContext, latest: TranscriptSegment): Promise<Suggestion[]>;
}
