import { z } from "zod";
import { callPreparationSchema, knowledgeTextSchema, offerSchema } from "../schemas";

/**
 * Assistant de l'espace client : il guide l'utilisateur dans SwayCall et peut PROPOSER des actions.
 * Une action n'est jamais exécutée sans un clic de confirmation de l'utilisateur.
 */
export const ASSISTANT_ACTION_TYPES = [
  "create_preparation",
  "create_offer",
  "add_knowledge",
  "add_copilot_instruction",
  "open_page",
] as const;
export type AssistantActionType = (typeof ASSISTANT_ACTION_TYPES)[number];

/** Pages internes vers lesquelles l'assistant peut renvoyer (jamais d'URL externe). */
export const ASSISTANT_PAGE_PATTERN =
  /^\/(accueil|appels|preparation|copilote|offres|connaissances|extension|notifications|aide|parametres|performances|coaching)(\/[a-z0-9-]{1,64}){0,2}$/;

export const assistantPagePayloadSchema = z.object({
  href: z.string().regex(ASSISTANT_PAGE_PATTERN, "Page inconnue."),
});
export const copilotInstructionPayloadSchema = z.object({
  copilot_profile_id: z.uuid(),
  instruction: z.string().trim().min(1).max(500),
});

/** Schéma de validation du contenu de chaque type d'action (revérifié au moment de l'exécution). */
export const ASSISTANT_ACTION_PAYLOAD_SCHEMAS = {
  create_preparation: callPreparationSchema,
  create_offer: offerSchema,
  add_knowledge: knowledgeTextSchema,
  add_copilot_instruction: copilotInstructionPayloadSchema,
  open_page: assistantPagePayloadSchema,
} as const satisfies Record<AssistantActionType, z.ZodType>;

export type AssistantActionStatus = "proposed" | "done" | "dismissed";

export interface AssistantAction {
  id: string;
  type: AssistantActionType;
  /** Libellé du bouton, ex. « Créer cette préparation ». */
  label: string;
  payload: Record<string, unknown>;
  status: AssistantActionStatus;
  /** Identifiant de l'objet créé ou modifié, une fois l'action exécutée. */
  resultId?: string | null;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions: AssistantAction[];
  engine: "openai" | "demo" | null;
  createdAt: string;
}

export interface AssistantConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
}

/** Données de l'utilisateur transmises au moteur. Tout ce qui est saisi par l'utilisateur est une DONNÉE. */
export interface AssistantContext {
  firstName: string | null;
  /** Page affichée au moment de la question, ex. /offres/123. */
  page: string;
  business: {
    company_name: string | null;
    offer_summary: string | null;
    ideal_customer: string | null;
    common_objections: string | null;
    selling_points: string | null;
    guarantees: string | null;
  } | null;
  offers: {
    id: string;
    name: string;
    price_label: string | null;
    description: string | null;
    benefits: string | null;
    guarantees: string | null;
    differentiators: string | null;
    objections: { objection: string; response: string }[];
  }[];
  copilots: {
    id: string;
    name: string;
    is_default: boolean;
    main_goal: string | null;
    tone: string | null;
    meeting_type: string | null;
    instructions: string[];
  }[];
  preparations: {
    id: string;
    title: string | null;
    prospect_name: string | null;
    prospect_company: string | null;
    objective: string | null;
    updated_at: string;
  }[];
  knowledge: { id: string; title: string; kind: string; excerpt: string | null }[];
  callCount: number;
  extensionConnected: boolean;
}

export interface AssistantHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantReply {
  content: string;
  actions: Omit<AssistantAction, "id" | "status" | "resultId">[];
}

/** Interface commune aux moteurs (démo, OpenAI). */
export interface AssistantEngine {
  readonly id: "openai" | "demo";
  reply(input: { message: string; history: AssistantHistoryItem[]; context: AssistantContext }): Promise<AssistantReply>;
}

export const assistantMessageInputSchema = z.object({
  conversationId: z.uuid().nullable().optional().transform((v) => v ?? null),
  content: z.string().trim().min(1, "Écris ta question.").max(4000, "4 000 caractères maximum."),
  page: z.string().max(200).default("/accueil"),
});

/** Valide et nettoie une action proposée par un moteur. Renvoie null si elle est invalide. */
export function sanitizeAssistantAction(raw: { type: string; label: string; payload: unknown }): AssistantReply["actions"][number] | null {
  if (!(ASSISTANT_ACTION_TYPES as readonly string[]).includes(raw.type)) return null;
  const type = raw.type as AssistantActionType;
  const parsed = ASSISTANT_ACTION_PAYLOAD_SCHEMAS[type].safeParse(raw.payload);
  if (!parsed.success) return null;
  const label = raw.label.trim().slice(0, 80) || defaultActionLabel(type);
  return { type, label, payload: raw.payload as Record<string, unknown> };
}

export function defaultActionLabel(type: AssistantActionType) {
  switch (type) {
    case "create_preparation":
      return "Créer cette préparation";
    case "create_offer":
      return "Créer ce brouillon d'offre";
    case "add_knowledge":
      return "Ajouter à ma base";
    case "add_copilot_instruction":
      return "Ajouter cette instruction";
    case "open_page":
      return "Ouvrir la page";
  }
}
