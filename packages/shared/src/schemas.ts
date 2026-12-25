import { marketingPaths } from "./marketing";
import { z } from "zod";
import { ACTIVITY_TYPES, DEFAULT_TIME_ZONE, type ActivityType } from "./constants";
import { zonedLocalToIso } from "./time";

/** Texte facultatif : chaîne vide → null, espaces supprimés. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const requiredText = (max: number, message = "Ce champ est requis.") =>
  z.string().trim().min(1, message).max(max, `${max} caractères maximum.`);

/** URL facultative, on ajoute https:// si l'utilisateur l'a omis. */
export const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v === "" ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`))
  .refine((v) => {
    if (v === null) return true;
    try {
      const u = new URL(v);
      return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Cette adresse ne semble pas valide.")
  .nullable()
  .optional()
  .transform((v) => v ?? null);

export const uuidOrNull = z
  .union([z.uuid(), z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

export const activityTypeSchema = z.enum(["agency", "coaching", "consulting", "freelance", "closing", "other"]);

// --- Onboarding ------------------------------------------------------------
export const ONBOARDING_STEPS = ["identity", "company", "activity", "offer", "goal", "extension", "done"] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const onboardingIdentitySchema = z.object({
  first_name: requiredText(80, "Indique ton prénom."),
  last_name: optionalText(80),
});
export const onboardingCompanySchema = z.object({
  company_name: optionalText(160),
  website: optionalUrl,
});
export const onboardingActivitySchema = z.object({
  activity_type: activityTypeSchema.nullable().optional().transform((v) => v ?? null),
  activity_other: optionalText(120),
});
export const onboardingOfferSchema = z.object({ offer_summary: optionalText(2000) });
export const onboardingGoalSchema = z.object({
  main_goal: optionalText(120),
  main_goal_other: optionalText(500),
});

// --- Profil commercial (niveau 2) -------------------------------------------
export const businessProfileSchema = z.object({
  company_name: optionalText(160),
  website: optionalUrl,
  activity_type: activityTypeSchema.nullable().optional().transform((v) => v ?? null),
  activity_other: optionalText(120),
  offer_summary: optionalText(2000),
  description: optionalText(10000),
  ideal_customer: optionalText(5000),
  prospect_pains: optionalText(5000),
  selling_points: optionalText(5000),
  common_objections: optionalText(5000),
  objection_responses: optionalText(10000),
  competitors: optionalText(5000),
  sales_process: optionalText(5000),
  positioning: optionalText(5000),
  guarantees: optionalText(5000),
  goals: optionalText(5000),
  tone: optionalText(2000),
  instructions: optionalText(5000),
});
export type BusinessProfileInput = z.infer<typeof businessProfileSchema>;

// --- Offres --------------------------------------------------------------------
export const objectionPairSchema = z.object({
  objection: z.string().trim().max(1000),
  response: z.string().trim().max(3000),
});
export const offerSchema = z.object({
  name: requiredText(160, "Donne un nom à ton offre."),
  description: optionalText(5000),
  price_label: optionalText(160),
  ideal_customer: optionalText(5000),
  problems: optionalText(5000),
  benefits: optionalText(5000),
  features: optionalText(5000),
  selling_points: optionalText(5000),
  differentiators: optionalText(5000),
  guarantees: optionalText(5000),
  objections: z
    .array(objectionPairSchema)
    .max(50)
    .default([])
    .transform((list) => list.filter((o) => o.objection || o.response)),
  notes: optionalText(10000),
});
export type OfferInput = z.infer<typeof offerSchema>;

// --- Profils de copilote ------------------------------------------------------
export const copilotProfileSchema = z.object({
  name: requiredText(120, "Donne un nom à ce profil."),
  description: optionalText(2000),
  meeting_type: optionalText(60),
  main_goal: optionalText(1000),
  tone: optionalText(60),
  methodology: optionalText(60),
  behavior: z.record(z.string().max(60), z.union([z.boolean(), z.string().max(500)])).default({}),
  instructions: z
    .array(z.string().trim().max(500))
    .max(30)
    .default([])
    .transform((l) => l.filter(Boolean)),
  offer_ids: z.array(z.uuid()).max(50).default([]),
  knowledge_ids: z.array(z.uuid()).max(200).default([]),
});
export type CopilotProfileInput = z.infer<typeof copilotProfileSchema>;

// --- Base de connaissances ------------------------------------------------------
export const knowledgeKindSchema = z.enum([
  "text", "note", "script", "objection", "company", "service", "case_study", "testimonial", "file", "url",
]);
export const knowledgeTextSchema = z.object({
  title: requiredText(200, "Donne un titre à cette source."),
  kind: knowledgeKindSchema.exclude(["file", "url"]),
  category: optionalText(80),
  content: requiredText(200000, "Ajoute un contenu."),
  offer_id: uuidOrNull,
  copilot_profile_ids: z.array(z.uuid()).max(50).default([]),
});
export const knowledgeUrlSchema = z.object({
  title: requiredText(200, "Donne un titre à cette source."),
  url: optionalUrl.refine((v) => v !== null, "Indique une adresse."),
  category: optionalText(80),
  offer_id: uuidOrNull,
  copilot_profile_ids: z.array(z.uuid()).max(50).default([]),
});
export const knowledgeMetaSchema = z.object({
  title: requiredText(200, "Donne un titre à cette source."),
  category: optionalText(80),
  content: optionalText(200000),
  offer_id: uuidOrNull,
  copilot_profile_ids: z.array(z.uuid()).max(50).default([]),
});

// --- Préparation d'appel -----------------------------------------------------------
/** Date et heure saisies dans un champ datetime-local, interprétées dans le fuseau par défaut (Paris). */
const scheduledAt = z
  .string()
  .trim()
  .max(40)
  .nullable()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const iso = zonedLocalToIso(v, DEFAULT_TIME_ZONE);
    if (!iso) {
      ctx.addIssue({ code: "custom", message: "Cette date ne semble pas valide." });
      return z.NEVER;
    }
    return iso;
  });

const durationMinutes = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 5 || n > 600) {
      ctx.addIssue({ code: "custom", message: "Entre 5 et 600 minutes." });
      return z.NEVER;
    }
    return n;
  });

/** Lien de visioconférence : https uniquement (il est ouvert dans un nouvel onglet). */
const meetingUrl = z
  .string()
  .trim()
  .max(1000, "Lien trop long.")
  .transform((v) => (v === "" ? null : /^https?:\/\//i.test(v) ? v.replace(/^http:/i, "https:") : `https://${v}`))
  .refine((v) => {
    if (v === null) return true;
    try {
      const u = new URL(v);
      return u.protocol === "https:" && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Ce lien ne semble pas valide.")
  .nullable()
  .optional()
  .transform((v) => v ?? null);

export const callPreparationSchema = z.object({
  title: optionalText(200),
  prospect_name: optionalText(160),
  prospect_company: optionalText(160),
  prospect_website: optionalUrl,
  meeting_type: optionalText(60),
  context: optionalText(5000),
  known_info: optionalText(5000),
  objective: optionalText(2000),
  notes: optionalText(5000),
  offer_id: uuidOrNull,
  copilot_profile_id: uuidOrNull,
  objections_to_anticipate: optionalText(5000),
  scheduled_at: scheduledAt,
  duration_minutes: durationMinutes,
  meeting_url: meetingUrl,
  calendar_event_id: uuidOrNull,
});
export type CallPreparationInput = z.infer<typeof callPreparationSchema>;

// --- Appels ---------------------------------------------------------------------------
export const callUpdateSchema = z.object({
  title: requiredText(200, "Le titre ne peut pas être vide."),
  prospect_name: optionalText(160),
  prospect_company: optionalText(160),
});

/** Résultat commercial d'un rendez-vous : un montant n'est accepté que pour un contrat signé. */
export const callOutcomeSchema = z
  .object({
    outcome: z.enum(["won", "in_progress", "follow_up", "lost"]).nullable(),
    amount: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((v, ctx) => {
        if (v === null || v === undefined || v === "") return null;
        const n = typeof v === "number" ? v : Number(String(v).replace(/\s/g, "").replace(",", "."));
        if (!Number.isFinite(n) || n < 0 || n > 9_999_999_999) {
          ctx.addIssue({ code: "custom", message: "Indique un montant valide." });
          return z.NEVER;
        }
        return Math.round(n * 100) / 100;
      }),
  })
  .transform((v) => ({ outcome: v.outcome, amount: v.outcome === "won" ? v.amount : null }));

// --- API extension ------------------------------------------------------------------------
export const extensionTokenRequestSchema = z.discriminatedUnion("grant_type", [
  z.object({
    grant_type: z.literal("authorization_code"),
    code: z.string().min(20).max(200),
    code_verifier: z.string().min(43).max(128),
    extension_id: z.string().min(1).max(64),
  }),
  z.object({
    grant_type: z.literal("refresh_token"),
    refresh_token: z.string().min(20).max(200),
  }),
]);

export const startCallSchema = z.object({
  title: z.string().trim().max(200).optional(),
  preparationId: uuidOrNull,
  copilotProfileId: uuidOrNull,
  offerId: uuidOrNull,
  prospectName: optionalText(160),
  platform: z.literal("google_meet"),
  consentAcknowledged: z.literal(true),
  consentNoticeVersion: z.string().max(60),
  mode: z.enum(["live", "demo"]),
});

export const segmentsBatchSchema = z.object({
  segments: z
    .array(
      z.object({
        clientId: z.string().min(1).max(120),
        source: z.enum(["user", "prospect"]),
        text: z.string().trim().min(1).max(20000),
        offsetMs: z.number().int().min(0).max(24 * 3600 * 1000),
      }),
    )
    .min(1)
    .max(100),
});

export const suggestionsBatchSchema = z.object({
  suggestions: z
    .array(
      z.object({
        clientId: z.string().min(1).max(120),
        kind: z.enum(["reply", "objection", "question", "key_info", "buying_signal", "opportunity"]),
        title: z.string().trim().min(1).max(200),
        body: z.string().trim().min(1).max(2000),
        triggerText: z.string().max(2000).optional(),
        offsetMs: z.number().int().min(0),
        engine: z.enum(["demo", "openai"]),
      }),
    )
    .min(1)
    .max(50),
});

export const endCallSchema = z.object({
  status: z.enum(["completed", "interrupted", "failed"]).default("completed"),
  durationSeconds: z.number().int().min(0).max(24 * 3600),
});

export const suggestRequestSchema = z.object({
  recent: z
    .array(
      z.object({
        source: z.enum(["user", "prospect"]),
        text: z.string().max(4000),
        offsetMs: z.number().int().min(0),
      }),
    )
    .min(1)
    .max(30),
  previousTitles: z.array(z.string().max(200)).max(30).default([]),
  /** Dernières suggestions montrées, dans l'ordre, avec la réplique et si le vendeur l'a reprise : le fil à poursuivre. */
  previous: z.array(z.object({ title: z.string().max(200), say: z.string().max(300).default(""), said: z.boolean().default(false) })).max(10).default([]),
  /** Demande explicite du vendeur (bouton « Aide ») : une suggestion est attendue même sans déclencheur. */
  manual: z.boolean().default(false),
  /** Mémoire compacte de l'appel depuis le début (besoins, budget, objections…), tenue par l'extension. */
  memory: z.string().max(2500).default(""),
  /** Dernière phrase du prospect encore en cours : suggestion préparée par anticipation. */
  partial: z.boolean().default(false),
});

/** Mise à jour de la mémoire de l'appel à partir des nouveaux échanges. */
export const callMemoryRequestSchema = z.object({
  memory: z.string().max(2500).default(""),
  segments: z
    .array(
      z.object({
        source: z.enum(["user", "prospect"]),
        text: z.string().max(4000),
      }),
    )
    .min(1)
    .max(60),
});

/** Inscription à la liste d'attente (site public). `website` est un champ piège invisible pour les robots. */
export const waitlistSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Cette adresse email ne semble pas valide.")),
  firstName: optionalText(80),
  activity: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.enum(ACTIVITY_TYPES.map((a) => a.value) as [ActivityType, ...ActivityType[]]).nullable(),
  ),
  website: z.string().max(0).optional(),
});
export type WaitlistInput = z.input<typeof waitlistSchema>;

/** Pages publiques mesurées. Aucune page de l'espace connecté. */
export const MEASURED_PATHS = ["/", "/en", "/liste-attente", ...marketingPaths] as const;

const shortText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) || undefined : undefined), z.string().optional());

/** Mesure d'audience du site public : ni adresse email, ni identifiant, ni contenu saisi. */
export const siteEventSchema = z
  .object({
    // ping : la page est toujours ouverte (présence en direct) ; leave : elle se ferme.
    kind: z.enum(["view", "click", "signup", "ping", "leave"]),
    path: z.enum(MEASURED_PATHS),
    label: shortText(80),
    zone: shortText(40),
    source: shortText(100),
  })
  .refine((e) => e.kind !== "click" || e.label, { message: "Un clic doit avoir un libellé." });
export type SiteEventInput = z.input<typeof siteEventSchema>;

/** Outil gratuit du site public, généré par l'IA : la page de l'outil et les valeurs de ses champs, dans l'ordre. */
export const freeToolRequestSchema = z.object({
  path: z.string().startsWith("/outils/").max(80),
  values: z.array(z.string().max(20000)).min(1).max(8),
});
export type FreeToolRequest = z.infer<typeof freeToolRequestSchema>;
