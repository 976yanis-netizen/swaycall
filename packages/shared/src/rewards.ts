import { z } from "zod";

/*
 * SwayCall Rewards : règles partagées (normalisation d'adresse, périodes, paliers) et schémas des formulaires.
 * Les tables et fonctions SQL correspondantes sont dans supabase/migrations/*_rewards.sql.
 */

export const REWARDS_SESSION_COOKIE = "sc_rewards";
export const REWARDS_REFERRAL_COOKIE = "sc_rewards_ref";
export const REWARDS_DEVICE_COOKIE = "sc_rewards_device";

/** Adresse canonique : Gmail ignore les points et le suffixe +, les autres seulement le suffixe +. Même règle qu'en SQL. */
export function canonicalEmail(email: string): string {
  const [rawLocal = "", rawDomain = ""] = email.trim().toLowerCase().split("@");
  const local = rawLocal.split("+")[0] ?? "";
  if (rawDomain === "gmail.com" || rawDomain === "googlemail.com") return local.replace(/\./g, "") + "@gmail.com";
  return local + "@" + rawDomain;
}

/** Domaines d'adresses jetables les plus courants : refusés à l'inscription Rewards. */
export const DISPOSABLE_DOMAINS = new Set([
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.info",
  "sharklasers.com",
  "10minutemail.com",
  "10minutemail.net",
  "temp-mail.org",
  "tempmail.com",
  "tempmail.net",
  "trashmail.com",
  "trashmail.fr",
  "jetable.org",
  "getnada.com",
  "nada.email",
  "maildrop.cc",
  "dispostable.com",
  "throwawaymail.com",
  "fakeinbox.com",
  "mohmal.com",
  "emailondeck.com",
  "mintemail.com",
  "spamgourmet.com",
  "mailnesia.com",
  "tempr.email",
  "discard.email",
  "moakt.com",
  "mail.tm",
]);
export const isDisposableEmail = (email: string) => DISPOSABLE_DOMAINS.has(email.trim().toLowerCase().split("@")[1] ?? "");

/** Semaine ISO (lundi au dimanche) d'une date, en heure de Paris : « 2026-W51 ». */
export function isoWeekKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(date)
    .split("-")
    .map(Number);
  const d = new Date(Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export interface RewardsTier {
  name: string;
  min: number;
}
export const tiersSchema = z
  .array(z.object({ name: z.string().trim().min(2).max(24), min: z.number().int().min(0).max(10_000_000) }))
  .min(1)
  .max(8)
  .refine((t) => t[0]?.min === 0, "Le premier palier commence à 0 point.")
  .refine((t) => t.every((x, i) => i === 0 || x.min > t[i - 1]!.min), "Les seuils doivent être croissants.");

/** Palier actuel et suivant pour un total de points gagnés. */
export function tierFor(tiers: RewardsTier[], earned: number) {
  const sorted = [...tiers].sort((a, b) => a.min - b.min);
  let index = 0;
  sorted.forEach((t, i) => {
    if (earned >= t.min) index = i;
  });
  const current = sorted[index] ?? { name: "Membre", min: 0 };
  const next = sorted[index + 1] ?? null;
  const progress = next ? Math.min(1, Math.max(0, (earned - current.min) / (next.min - current.min))) : 1;
  return { current, next, progress, level: index + 1 };
}

/** Code de parrainage : 8 caractères sans ambiguïté (pas de O, I, L, 0, 1). */
export const REFERRAL_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const referralCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{8}$/);

export const MISSION_ICONS = [
  "sparkles",
  "mail-check",
  "user-plus",
  "clipboard-list",
  "message-square",
  "at-sign",
  "share-2",
  "pen-line",
  "rocket",
  "star",
  "calendar",
  "video",
  "heart",
  "trophy",
  "gift",
] as const;
export type MissionIcon = (typeof MISSION_ICONS)[number];

export const ITEM_CATEGORIES = {
  abonnement: "Abonnement",
  minutes: "Heures de copilote",
  reduction: "Réduction",
  acces: "Accès anticipé",
  fondateur: "Offre fondatrice",
  ressource: "Ressource",
  coaching: "Coaching",
  physique: "Produit physique",
  edition: "Édition limitée",
} as const;
export type ItemCategory = keyof typeof ITEM_CATEGORIES;

export const FULFILLMENTS = {
  launch: "Réservé pour le lancement",
  access: "Invitation à la bêta",
  digital: "Lien ou code immédiat",
  manual: "Remis par l'équipe",
  shipping: "Envoi postal",
} as const;
export type Fulfillment = keyof typeof FULFILLMENTS;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Cette adresse email ne semble pas valide."));

export const rewardsJoinSchema = z.object({
  email,
  referral: z.preprocess((v) => (v === "" || v === null ? undefined : v), referralCodeSchema.optional()).catch(undefined),
  website: z.string().max(0).optional(),
});
export const rewardsLoginSchema = z.object({ email, website: z.string().max(0).optional() });

/** Pseudonyme public du classement : lettres, chiffres, espaces et quelques signes, pas de lien. */
export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "2 caractères minimum.")
  .max(24, "24 caractères maximum.")
  .regex(/^[\p{L}\p{N} ._'-]+$/u, "Lettres, chiffres, espaces, points et tirets uniquement.")
  .refine((v) => !/(https?|www\.|\.com|\.fr)/i.test(v), "Pas de lien dans le pseudonyme.");

export const missionSubmissionSchema = z.object({
  missionId: z.uuid(),
  proof: z.string().trim().max(2000).optional(),
  answers: z.array(z.string().trim().max(600)).max(12).optional(),
});

export const shippingSchema = z.object({
  name: z.string().trim().min(2, "Indique ton nom.").max(80),
  line1: z.string().trim().min(3, "Indique ton adresse.").max(120),
  line2: z.string().trim().max(120).optional().default(""),
  postalCode: z.string().trim().min(3, "Code postal requis.").max(12),
  city: z.string().trim().min(2, "Ville requise.").max(80),
  country: z.string().trim().min(2).max(60).default("France"),
});
export type ShippingAddress = z.infer<typeof shippingSchema>;

/** Date facultative venant d'un champ datetime-local (heure de Paris), ou vide. */
const optionalDate = z.preprocess((v) => (v === "" || v == null ? null : v), z.string().max(40).nullable());
const optionalHttps = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z
    .string()
    .trim()
    .max(500)
    .refine((v) => /^https:\/\/[^\s]+\.[^\s]+$/.test(v), "Lien https:// requis.")
    .nullable(),
);
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]{2,60}$/, "Identifiant : lettres minuscules, chiffres et tirets.");
const status = z.enum(["draft", "active", "archived"]);
const optionalPositiveInt = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z.number().int().min(0).max(10_000_000).nullable(),
);

export const missionAdminSchema = z
  .object({
    slug,
    title: z.string().trim().min(2).max(80),
    description: z.string().trim().max(600).default(""),
    icon: z.enum(MISSION_ICONS),
    points: z.coerce.number().int().min(1).max(100_000),
    cadence: z.enum(["once", "weekly", "repeatable"]),
    validation: z.enum(["auto", "form", "manual"]),
    autoRule: z.preprocess((v) => (v === "" || v == null ? null : v), z.enum(["signup", "referral"]).nullable()),
    proof: z.enum(["none", "url", "text"]),
    questions: z.string().max(4000).default(""),
    actionUrl: optionalHttps,
    actionLabel: z.string().trim().max(40).default(""),
    maxPerMember: optionalPositiveInt,
    eventId: z.preprocess((v) => (v === "" || v == null ? null : v), z.uuid().nullable()),
    startsAt: optionalDate,
    endsAt: optionalDate,
    status,
    sort: z.coerce.number().int().min(0).max(10_000).default(100),
  })
  .refine((m) => (m.validation === "auto") === (m.autoRule !== null), {
    message: "Une mission automatique a une règle, les autres non.",
    path: ["autoRule"],
  });

/** Questions d'un questionnaire, une par ligne : « Question | choix 1 / choix 2 » (sans choix = réponse libre). */
export function parseQuestions(text: string): { label: string; options: string[] }[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((line) => {
      const [label = "", options = ""] = line.split("|");
      return {
        label: label.trim().slice(0, 200),
        options: options
          .split("/")
          .map((o) => o.trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 8),
      };
    })
    .filter((q) => q.label.length > 1);
}
export const formatQuestions = (questions: { label: string; options: string[] }[]) =>
  questions.map((q) => (q.options.length ? `${q.label} | ${q.options.join(" / ")}` : q.label)).join("\n");

export const itemAdminSchema = z.object({
  slug,
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(800).default(""),
  category: z.enum(Object.keys(ITEM_CATEGORIES) as [ItemCategory, ...ItemCategory[]]),
  cost: z.coerce.number().int().min(1).max(10_000_000),
  stock: optionalPositiveInt,
  perMemberLimit: z.coerce.number().int().min(1).max(100),
  fulfillment: z.enum(Object.keys(FULFILLMENTS) as [Fulfillment, ...Fulfillment[]]),
  digitalContent: z.string().trim().max(500).default(""),
  startsAt: optionalDate,
  endsAt: optionalDate,
  status,
  sort: z.coerce.number().int().min(0).max(10_000).default(100),
});

export const eventAdminSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(600).default(""),
  startsAt: z.string().min(1, "Date de début requise.").max(40),
  endsAt: z.string().min(1, "Date de fin requise.").max(40),
  multiplier: z.coerce.number().min(1).max(5),
  status,
});

export const settingsAdminSchema = z.object({
  refereeBonus: z.coerce.number().int().min(0).max(100_000),
  referralHoldHours: z.coerce.number().int().min(0).max(2160),
  referralWeeklyCap: z.coerce.number().int().min(0).max(1000),
  signupsPerIpDaily: z.coerce.number().int().min(1).max(1000),
  tiers: z.string().max(1000),
});

/** « Membre:0, Ambassadeur:500 » → paliers. */
export function parseTiers(text: string) {
  return tiersSchema.safeParse(
    text
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const [name = "", min = ""] = s.split(":");
        return { name: name.trim(), min: Number(min.trim()) };
      }),
  );
}

export const adjustmentSchema = z.object({
  memberId: z.uuid(),
  amount: z.coerce
    .number()
    .int()
    .min(-100_000)
    .max(100_000)
    .refine((n) => n !== 0, "Montant non nul."),
  label: z.string().trim().min(3, "Indique un motif.").max(160),
});
