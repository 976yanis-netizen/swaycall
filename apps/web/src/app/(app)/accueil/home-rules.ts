import { MEETING_TYPES } from "@swaycall/shared";

/*
 * Règles pures de l'accueil (sans accès aux données), testées dans home-rules.test.ts.
 * Chaque mesure distingue trois cas : valeur mesurée, absence confirmée (zéro, liste vide) et indisponibilité
 * (lecture en échec ou source inexistante). Une indisponibilité ne valide jamais une condition métier.
 */

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
export const DEFAULT_PERIOD: Period = 30;

export function parsePeriod(raw: string | string[] | undefined): Period {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return (PERIODS as readonly number[]).includes(n) ? (n as Period) : DEFAULT_PERIOD;
}

export const DAY_MS = 86_400_000;
/** Fenêtre propre du module Progression, indépendante du sélecteur du bandeau. */
export const PROGRESS_WINDOW_DAYS = 30;
export const PREP_LIMIT = 3;
export const CALL_LIMIT = 4;

/** Booléen lu en base : `null` quand la lecture a échoué. */
export type Known<T> = T | null;

export type Trend = { direction: "up" | "down" | "flat"; label: string };
export type Metric = { key: string; label: string } & ({ state: "value"; display: string; trend: Trend | null } | { state: "unavailable" });

export type HeroAction = { kind: "extension" | "transcript" | "preparation" | "first-preparation" | "default"; href: string; label: string };

export type PreparationRow = {
  id: string;
  name: string;
  meta: string | null;
  objective: string | null;
  ready: boolean;
};

export type CallRow = {
  id: string;
  name: string;
  initial: string | null;
  meta: string;
  startedAt: string;
  status: string | null;
};

export type SetupStep = { key: string; label: string; href: string; done: Known<boolean> };

export type HomeView = {
  /** Instant de référence du rendu (ISO), réutilisé pour l'affichage. */
  now: string;
  period: Period;
  metrics: Metric[];
  reportNote: string | null;
  greeting: string;
  sentence: string;
  action: HeroAction;
  preparations: { state: "error" } | { state: "ok"; rows: PreparationRow[] };
  calls: { state: "error" } | { state: "ok"; rows: CallRow[] };
  extensionSession: Known<boolean>;
  progress: null | { state: "error" } | { state: "ok"; useful: number; rated: number };
  setup: null | { hidden: boolean; steps: SetupStep[]; nextStep: SetupStep | null; determinate: boolean; doneCount: number };
};

/* ---------- Formatage ---------- */

const callDayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });
const callDayYearFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric" });
const callTimeFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
const yearFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric" });

/** « 12 déc. à 14:30 », avec l'année si elle diffère de l'année en cours. */
export function formatCallDate(iso: string, now: Date) {
  const d = new Date(iso);
  const day = yearFmt.format(d) === yearFmt.format(now) ? callDayFmt.format(d) : callDayYearFmt.format(d);
  return `${day} à ${callTimeFmt.format(d)}`;
}

export function formatMinutes(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

export const meetingLabel = (v: string | null) => (v ? (MEETING_TYPES.find((t) => t.value === v)?.label ?? null) : null);
export const clean = (s: string | null | undefined) => {
  const t = s?.trim();
  return t ? t : null;
};
export const joinDot = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

/** Variation en nombre (« +8 appels », « −2 appels », « Stable »). */
export function countTrend(current: number, previous: number, unit: [string, string]): Trend {
  const diff = current - previous;
  if (diff === 0) return { direction: "flat", label: "Stable" };
  const n = Math.abs(diff);
  return { direction: diff > 0 ? "up" : "down", label: `${diff > 0 ? "+" : "−"}${n} ${n > 1 ? unit[1] : unit[0]}` };
}

/* ---------- Règles de priorité de la bienvenue ---------- */

export type PriorityInput = {
  realCompleted: Known<number>;
  session: Known<boolean>;
  recentTranscript: { callId: string; who: string | null } | null;
  preparations: PreparationRow[] | null;
};

export function pickHero(input: PriorityInput): { sentence: string; action: HeroAction } {
  const { realCompleted, session, recentTranscript, preparations } = input;
  const noRealCall = realCompleted === 0;

  if (noRealCall && session === false) {
    return {
      sentence: "Connecte l'extension Chrome pour retrouver tes préparations et utiliser le copilote dans Google Meet.",
      action: { kind: "extension", href: "/extension", label: "Connecter l'extension" },
    };
  }
  if (recentTranscript) {
    return {
      sentence: recentTranscript.who
        ? `La transcription de ton dernier rendez-vous avec ${recentTranscript.who} est disponible.`
        : "La transcription de ton dernier rendez-vous est disponible.",
      action: { kind: "transcript", href: `/appels/${recentTranscript.callId}`, label: "Relire la transcription" },
    };
  }
  if (noRealCall && session === true && preparations && preparations.length > 0) {
    const prep = preparations.find((p) => p.ready) ?? preparations[0];
    return prep.ready
      ? {
          sentence: `La préparation « ${prep.name} » est prête. Tu peux la sélectionner dans l'extension au moment de lancer ton appel.`,
          action: { kind: "preparation", href: `/preparation/${prep.id}`, label: "Ouvrir ma préparation" },
        }
      : {
          sentence: "Ajoute le contexte ou l'objectif avant ton premier appel.",
          action: { kind: "preparation", href: `/preparation/${prep.id}`, label: "Compléter ma préparation" },
        };
  }
  if (noRealCall && session === true && preparations && preparations.length === 0) {
    return {
      sentence: "Ajoute le prospect, le contexte et ton objectif. Tu retrouveras cette préparation dans l'extension.",
      action: { kind: "first-preparation", href: "/preparation/nouvelle", label: "Préparer mon premier appel" },
    };
  }
  return {
    sentence: "Prépare le contexte et l'objectif de ton prochain rendez-vous.",
    action: { kind: "default", href: "/preparation/nouvelle", label: "Préparer un rendez-vous" },
  };
}

/** Prochaine étape de configuration, en évitant de répéter la destination du bouton central. */
export function pickNextStep(steps: SetupStep[], heroHref: string): SetupStep | null {
  const todo = steps.filter((s) => s.done === false);
  return todo.find((s) => s.href !== heroHref) ?? null;
}

