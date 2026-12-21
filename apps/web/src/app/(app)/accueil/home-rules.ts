import { CALL_OUTCOMES, DEFAULT_TIME_ZONE, MEETING_TYPE_TITLES, detectMeetingPlatform, type CallOutcome } from "@swaycall/shared";

/*
 * Règles pures de l'accueil (sans accès aux données), testées dans home-rules.test.ts.
 * Chaque mesure distingue : valeur mesurée, absence confirmée (zéro, liste vide) et indisponibilité
 * (lecture en échec, `null`). Une indisponibilité ne valide jamais une condition métier
 * et n'est jamais remplacée par un zéro.
 */

export const DAY_MS = 86_400_000;
export const MINUTE_MS = 60_000;
/** Fenêtre de l'agenda affiché sur l'accueil. */
export const AGENDA_WINDOW_DAYS = 30;
/** Un rendez-vous est « imminent » à partir de ce délai avant son début. */
export const IMMINENT_MINUTES = 15;
/** Un appel terminé depuis moins de 24 h appelle la saisie de son résultat. */
export const RECENT_CALL_HOURS = 24;
/** Durée retenue quand un rendez-vous n'en précise pas (pour savoir s'il est en cours). */
export const DEFAULT_MEETING_MINUTES = 60;
export const ACTIVITY_WINDOW_DAYS = 30;
export const SALES_WINDOW_DAYS = 90;
export const RECENT_CALLS_LIMIT = 5;

/** Lecture en base : `null` quand elle a échoué. */
export type Known<T> = T | null;

export type Platform = "google_meet" | "zoom" | "teams" | "other";
export const PLATFORM_LABELS: Record<Platform, string> = { google_meet: "Google Meet", zoom: "Zoom", teams: "Microsoft Teams", other: "Visioconférence" };

/* ---------- Texte ---------- */

export const clean = (s: string | null | undefined) => {
  const t = s?.trim();
  return t ? t : null;
};
/** Un champ est renseigné s'il contient une vraie phrase, pas un simple mot de test. */
export const filled = (s: string | null | undefined, min = 12) => (clean(s)?.length ?? 0) >= min;
export const joinDot = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

/** Titres générés automatiquement par l'extension quand rien n'identifie le rendez-vous. */
const GENERIC_TITLE = /^rendez-vous( du \d{1,2} \S+| avec .+)?$/i;
export const isGenericTitle = (t: string | null) => !t || GENERIC_TITLE.test(t.trim());

export function initialsOf(name: string | null): string | null {
  const words = clean(name)?.split(/[\s'-]+/).filter((w) => /\p{L}/u.test(w)) ?? [];
  if (words.length === 0) return null;
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : "";
  return (first + last).toLocaleUpperCase("fr-FR");
}
export const firstNameOf = (name: string | null) => clean(name)?.split(/\s+/)[0] ?? null;

/* ---------- Identification d'un rendez-vous ---------- */

export type Identity = {
  /** « Thomas Dupont — Agence Nova » ou intitulé de remplacement. */
  name: string;
  /** Titre ou type de rendez-vous, quand il apporte une information. */
  subtitle: string | null;
  initials: string | null;
  /** Faux quand rien ne permet d'identifier le rendez-vous : on propose alors de le renommer. */
  identified: boolean;
};

/**
 * Nomme un rendez-vous à partir des seules informations saisies ou confirmées par l'utilisateur
 * (prospect, entreprise, titre). Rien n'est déduit des adresses ou des participants.
 */
export function meetingIdentity(input: { prospectName: string | null; company: string | null; title: string | null; meetingType: string | null }): Identity {
  const prospect = clean(input.prospectName);
  const company = clean(input.company);
  const title = clean(input.title);
  const customTitle = title && !isGenericTitle(title) ? title : null;
  const typeTitle = input.meetingType ? (MEETING_TYPE_TITLES[input.meetingType] ?? null) : null;

  if (prospect || company) {
    const name = prospect && company ? `${prospect} — ${company}` : (prospect ?? company)!;
    const subtitle = customTitle && customTitle !== prospect && customTitle !== company ? customTitle : typeTitle;
    return { name, subtitle, initials: initialsOf(prospect ?? company), identified: true };
  }
  if (customTitle) return { name: customTitle, subtitle: typeTitle, initials: null, identified: true };
  return { name: typeTitle ?? "Rendez-vous sans nom", subtitle: null, initials: null, identified: false };
}

/* ---------- Configuration du copilote ---------- */

export type SetupStepKey = "activite" | "clients" | "offre" | "arguments" | "extension" | "tarifs" | "objections" | "connaissances" | "essai";
export type SetupStep = { key: SetupStepKey; label: string; benefit: string; href: string; essential: boolean; done: Known<boolean> };

export type OfferInput = {
  id: string;
  description: string | null;
  benefits: string | null;
  ideal_customer: string | null;
  selling_points: string | null;
  differentiators: string | null;
  price_label: string | null;
  objections: unknown;
};
export type BusinessInput = {
  description: string | null;
  ideal_customer: string | null;
  selling_points: string | null;
  common_objections: string | null;
};
export type SetupInput = {
  business: Known<BusinessInput | null>;
  offers: Known<OfferInput[]>;
  knowledgeCount: Known<number>;
  extension: Known<boolean>;
  trialCount: Known<number>;
};

export type SetupView = {
  steps: SetupStep[];
  essentialsDone: number;
  essentialsTotal: number;
  optionalLeft: number;
  /** Toutes les étapes essentielles sont réellement terminées. */
  essentialsComplete: boolean;
  /** Aucune étape n'a encore été commencée (nouvel utilisateur). */
  fresh: boolean;
  /** Toutes les lectures ont abouti : l'avancement est fiable. */
  determinate: boolean;
  next: SetupStep | null;
};

const objectionCount = (raw: unknown) =>
  Array.isArray(raw) ? raw.filter((o) => o && typeof o === "object" && clean((o as { objection?: string }).objection ?? null)).length : 0;

/** Résultat d'une condition qui dépend de lectures pouvant échouer. */
const known = (deps: unknown[], value: () => boolean): Known<boolean> => (deps.some((d) => d === null) ? null : value());

export function buildSetup(input: SetupInput): SetupView | null {
  const { business, offers, knowledgeCount, extension, trialCount } = input;
  const b = business ?? null;
  const list = offers ?? [];
  const firstOffer = list[0]?.id;
  const offerHref = firstOffer ? `/offres/${firstOffer}` : "/offres/nouvelle";

  const steps: SetupStep[] = [
    {
      key: "activite",
      label: "Décris ton activité",
      benefit: "Le copilote présente ton activité avec tes mots, pas avec des généralités.",
      href: "/copilote/activite#description",
      essential: true,
      done: known([business], () => filled(b?.description, 30)),
    },
    {
      key: "clients",
      label: "Décris tes clients idéaux",
      benefit: "Ses réponses s'adaptent au profil et aux enjeux de tes prospects.",
      href: "/copilote/activite#ideal_customer",
      essential: true,
      done: known([business, offers], () => filled(b?.ideal_customer) || list.some((o) => filled(o.ideal_customer))),
    },
    {
      key: "offre",
      label: "Présente ta première offre",
      benefit: "Il peut décrire précisément ce que tu proposes pendant l'appel.",
      href: offerHref,
      essential: true,
      done: known([offers], () => list.some((o) => filled(o.description, 20) || filled(o.benefits, 20))),
    },
    {
      key: "arguments",
      label: "Ajoute tes arguments commerciaux",
      benefit: "Il s'appuie sur tes vrais arguments pour convaincre.",
      href: "/copilote/activite#selling_points",
      essential: true,
      done: known([business, offers], () => filled(b?.selling_points) || list.some((o) => filled(o.selling_points) || filled(o.differentiators))),
    },
    {
      key: "extension",
      label: "Installe l'extension Chrome",
      benefit: "Le copilote s'affiche directement dans Google Meet pendant tes rendez-vous.",
      href: "/extension",
      essential: true,
      done: extension,
    },
    {
      key: "tarifs",
      label: "Indique tes tarifs et conditions",
      benefit: "Il répond aux questions de prix sans improviser.",
      href: offerHref,
      essential: false,
      done: known([offers], () => list.some((o) => filled(o.price_label, 2))),
    },
    {
      key: "objections",
      label: "Liste tes objections fréquentes",
      benefit: "Il prépare des réponses aux objections que tu entends le plus.",
      href: "/copilote/activite#common_objections",
      essential: false,
      done: known([business, offers], () => filled(b?.common_objections) || list.some((o) => objectionCount(o.objections) > 0)),
    },
    {
      key: "connaissances",
      label: "Enrichis ta base de connaissances",
      benefit: "Il s'appuie sur tes documents, cas clients et méthodes.",
      href: "/connaissances",
      essential: false,
      done: knowledgeCount === null ? null : knowledgeCount > 0,
    },
    {
      key: "essai",
      label: "Teste le copilote en simulation",
      benefit: "Vois comment il t'accompagne avant ton premier vrai rendez-vous.",
      href: "/extension",
      essential: false,
      done: trialCount === null ? null : trialCount > 0,
    },
  ];

  const essentials = steps.filter((s) => s.essential);
  const essentialsDone = essentials.filter((s) => s.done === true).length;
  const optionalLeft = steps.filter((s) => !s.essential && s.done !== true).length;
  const determinate = steps.every((s) => s.done !== null);
  const essentialsComplete = essentials.every((s) => s.done === true);
  if (essentialsComplete && optionalLeft === 0) return null;
  // La prochaine étape est la première essentielle non faite, sinon la première facultative.
  const next = essentials.find((s) => s.done === false) ?? steps.find((s) => !s.essential && s.done === false) ?? null;
  return {
    steps,
    essentialsDone,
    essentialsTotal: essentials.length,
    optionalLeft,
    essentialsComplete,
    fresh: determinate && steps.every((s) => s.done === false),
    determinate,
    next,
  };
}

/* ---------- Agenda ---------- */

export type PrepInput = {
  id: string;
  title: string | null;
  prospect_name: string | null;
  prospect_company: string | null;
  meeting_type: string | null;
  objective: string | null;
  context: string | null;
  known_info: string | null;
  notes: string | null;
  objections_to_anticipate: string | null;
  offer_id: string | null;
  scheduled_at: string | null;
  duration_minutes: number | null;
  meeting_url: string | null;
  calendar_event_id: string | null;
  used_at: string | null;
};

export type EventInput = {
  id: string;
  provider: "google_calendar" | "calendly";
  ical_uid: string | null;
  status: "confirmed" | "tentative" | "cancelled";
  title: string | null;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  meeting_url: string | null;
  platform: Platform | null;
  attendees: unknown;
  is_private: boolean;
  classification: "commercial" | "non_commercial" | "unknown";
  prospect_name: string | null;
  prospect_company: string | null;
};

export type PrepState = "none" | "started" | "ready";

export type AgendaItem = {
  key: string;
  source: "manual" | "google_calendar" | "calendly";
  preparationId: string | null;
  eventId: string | null;
  identity: Identity;
  prospectFirstName: string | null;
  startsAt: string;
  endsAt: string;
  /** Durée renseignée (minutes), `null` si inconnue. */
  durationMinutes: number | null;
  meetingUrl: string | null;
  platform: Platform | null;
  prep: PrepState;
};

/** Une préparation est « prête » avec un objectif et du contexte ; « commencée » dès qu'un champ de fond est rempli. */
export function prepState(p: Pick<PrepInput, "objective" | "context" | "known_info" | "notes" | "objections_to_anticipate" | "offer_id"> | null): PrepState {
  if (!p) return "none";
  const objective = clean(p.objective);
  const background = clean(p.context) || clean(p.known_info);
  if (objective && background) return "ready";
  if (objective || background || clean(p.notes) || clean(p.objections_to_anticipate) || p.offer_id) return "started";
  return "none";
}

const externalAttendees = (raw: unknown) =>
  Array.isArray(raw) ? raw.filter((a) => a && typeof a === "object" && !(a as { self?: boolean }).self) : [];

/** Un événement importé n'apparaît que s'il ressemble à un rendez-vous avec quelqu'un, ou s'il a été marqué commercial. */
export function isMeetingEvent(e: EventInput): boolean {
  if (e.status === "cancelled" || e.all_day) return false;
  if (e.classification === "non_commercial") return false;
  if (e.classification === "commercial") return true;
  // Non classé : on écarte les événements privés et ceux sans participant externe (blocs de travail, rappels).
  return !e.is_private && externalAttendees(e.attendees).length > 0;
}

const endOf = (startIso: string, endIso: string | null, minutes: number | null) =>
  endIso ?? new Date(new Date(startIso).getTime() + (minutes ?? DEFAULT_MEETING_MINUTES) * MINUTE_MS).toISOString();

/**
 * Agenda des prochains rendez-vous : préparations planifiées à la main et événements importés,
 * fusionnés (une préparation liée à un événement ne fait qu'un), dédoublonnés entre agendas (iCalUID),
 * sans les rendez-vous terminés, annulés ou déjà lancés dans l'extension.
 */
export function buildAgenda(preps: PrepInput[], events: EventInput[], now: Date): AgendaItem[] {
  const nowMs = now.getTime();
  const horizon = nowMs + AGENDA_WINDOW_DAYS * DAY_MS;
  const eventsById = new Map(events.map((e) => [e.id, e]));
  const linkedEvents = new Set<string>();
  const items: AgendaItem[] = [];

  for (const p of preps) {
    if (p.used_at) continue;
    const ev = p.calendar_event_id ? eventsById.get(p.calendar_event_id) : undefined;
    if (p.calendar_event_id) linkedEvents.add(p.calendar_event_id);
    if (ev && (ev.status === "cancelled" || ev.classification === "non_commercial")) continue;
    // L'horaire de l'agenda fait foi (modifications d'horaire) ; sinon la saisie manuelle.
    const start = ev?.starts_at ?? p.scheduled_at;
    if (!start) continue;
    const end = ev ? endOf(ev.starts_at, ev.ends_at, null) : endOf(start, null, p.duration_minutes);
    const minutes = ev ? Math.round((new Date(end).getTime() - new Date(start).getTime()) / MINUTE_MS) : p.duration_minutes;
    const url = clean(p.meeting_url) ?? ev?.meeting_url ?? null;
    items.push({
      key: `prep:${p.id}`,
      source: ev ? ev.provider : "manual",
      preparationId: p.id,
      eventId: ev?.id ?? null,
      identity: meetingIdentity({
        prospectName: p.prospect_name ?? ev?.prospect_name ?? null,
        company: p.prospect_company ?? ev?.prospect_company ?? null,
        title: p.title ?? ev?.title ?? null,
        meetingType: p.meeting_type,
      }),
      prospectFirstName: firstNameOf(p.prospect_name ?? ev?.prospect_name ?? null),
      startsAt: new Date(start).toISOString(),
      endsAt: end,
      durationMinutes: minutes,
      meetingUrl: url,
      platform: ev?.platform ?? detectMeetingPlatform(url),
      prep: prepState(p),
    });
  }

  const seenUids = new Set<string>();
  for (const e of events) {
    if (linkedEvents.has(e.id) || !isMeetingEvent(e)) continue;
    if (e.ical_uid) {
      if (seenUids.has(e.ical_uid)) continue;
      seenUids.add(e.ical_uid);
    }
    const end = endOf(e.starts_at, e.ends_at, null);
    items.push({
      key: `event:${e.id}`,
      source: e.provider,
      preparationId: null,
      eventId: e.id,
      identity: meetingIdentity({ prospectName: e.prospect_name, company: e.prospect_company, title: e.title, meetingType: null }),
      prospectFirstName: firstNameOf(e.prospect_name),
      startsAt: new Date(e.starts_at).toISOString(),
      endsAt: end,
      durationMinutes: Math.round((new Date(end).getTime() - new Date(e.starts_at).getTime()) / MINUTE_MS),
      meetingUrl: e.meeting_url,
      platform: e.platform ?? detectMeetingPlatform(e.meeting_url),
      prep: "none",
    });
  }

  return items
    .filter((i) => new Date(i.endsAt).getTime() > nowMs && new Date(i.startsAt).getTime() <= horizon)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.key.localeCompare(b.key));
}

/* ---------- Appels récents ---------- */

export type CallInput = {
  id: string;
  title: string;
  prospect_name: string | null;
  prospect_company: string | null;
  meeting_type: string | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  status: "live" | "completed" | "interrupted" | "failed";
  transcription_mode: "none" | "demo" | "openai";
  outcome: CallOutcome | null;
  outcome_amount: number | null;
};

export type CallRow = {
  id: string;
  identity: Identity;
  startedAt: string;
  duration: string | null;
  demo: boolean;
  /** Pastille unique : résultat, résultat à renseigner, statut ou démo. */
  chip: { label: string; tone: "won" | "lost" | "open" | "todo" | "muted" } | null;
  href: string;
};

export const isRealCall = (c: Pick<CallInput, "transcription_mode">) => c.transcription_mode === "openai";
export const outcomeLabel = (o: CallOutcome) => CALL_OUTCOMES.find((x) => x.value === o)!.label;

export function formatMinutes(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** Pastille d'un appel : son résultat, sinon ce qu'il reste à faire, sinon son état. */
export function callChip(c: Pick<CallInput, "outcome" | "status" | "transcription_mode">): CallRow["chip"] {
  if (c.outcome) return { label: outcomeLabel(c.outcome), tone: c.outcome === "won" ? "won" : c.outcome === "lost" ? "lost" : "open" };
  if (c.transcription_mode === "demo") return { label: "Démo", tone: "muted" };
  if (c.status === "live") return { label: "En cours", tone: "open" };
  if (c.status === "failed") return { label: "Échec", tone: "muted" };
  if (isRealCall(c) && c.status === "completed") return { label: "Résultat à renseigner", tone: "todo" };
  return null;
}

export function toCallRow(c: CallInput): CallRow {
  const identity = meetingIdentity({ prospectName: c.prospect_name, company: c.prospect_company, title: c.title, meetingType: c.meeting_type });
  const demo = c.transcription_mode === "demo";
  return {
    id: c.id,
    identity,
    startedAt: c.started_at,
    duration: c.duration_seconds && c.duration_seconds > 0 ? formatMinutes(c.duration_seconds) : null,
    demo,
    chip: callChip(c),
    href: identity.identified ? `/appels/${c.id}` : `/appels/${c.id}?renommer=1`,
  };
}

/** Dernier appel réel terminé depuis moins de 24 h et sans résultat : on demande comment il s'est passé. */
export function pickRecentCall(calls: CallInput[], now: Date): CallInput | null {
  const nowMs = now.getTime();
  return (
    calls.find((c) => {
      if (!isRealCall(c) || c.status !== "completed" || c.outcome || !c.ended_at) return false;
      const age = nowMs - new Date(c.ended_at).getTime();
      return age >= 0 && age <= RECENT_CALL_HOURS * 3_600_000;
    }) ?? null
  );
}

/* ---------- Statistiques commerciales ---------- */

export type SalesStats = {
  won: number;
  lost: number;
  /** Opportunités encore ouvertes (en cours, relance prévue) : exclues du taux de closing. */
  open: number;
  /** Somme des montants renseignés pour les contrats signés. */
  amount: number;
  wonWithoutAmount: number;
  /** signés ÷ (signés + perdus) ; `null` tant qu'aucune opportunité n'est conclue. */
  closingRate: number | null;
  recorded: number;
};

export function computeSales(rows: { outcome: CallOutcome | null; outcome_amount: number | string | null }[]): SalesStats {
  let won = 0;
  let lost = 0;
  let open = 0;
  let amount = 0;
  let wonWithoutAmount = 0;
  for (const r of rows) {
    if (r.outcome === "won") {
      won++;
      const n = r.outcome_amount === null ? null : Number(r.outcome_amount);
      if (n === null || !Number.isFinite(n)) wonWithoutAmount++;
      else amount += n;
    } else if (r.outcome === "lost") lost++;
    else if (r.outcome === "in_progress" || r.outcome === "follow_up") open++;
  }
  const decided = won + lost;
  return { won, lost, open, amount, wonWithoutAmount, closingRate: decided > 0 ? won / decided : null, recorded: won + lost + open };
}

/* ---------- Prochaine action ---------- */

export type Focus =
  | { kind: "imminent"; item: AgendaItem }
  | { kind: "outcome"; call: CallInput }
  | { kind: "next"; item: AgendaItem }
  | { kind: "setup" }
  | { kind: "plan" };

/**
 * Une seule action principale, par ordre de priorité :
 * 1. rendez-vous imminent ou en cours (même si la configuration est incomplète) ;
 * 2. résultat d'un rendez-vous qui vient de se terminer ;
 * 3. prochain rendez-vous planifié (préparer, reprendre, ou confirmer qu'il est prêt) ;
 * 4. configuration essentielle incomplète ;
 * 5. sinon, planifier un rendez-vous.
 */
export function pickFocus(input: { agenda: AgendaItem[]; recentCall: CallInput | null; setup: SetupView | null; now: Date }): Focus {
  const { agenda, recentCall, setup, now } = input;
  const nowMs = now.getTime();
  const first = agenda[0];
  if (first && new Date(first.startsAt).getTime() - nowMs <= IMMINENT_MINUTES * MINUTE_MS) return { kind: "imminent", item: first };
  if (recentCall) return { kind: "outcome", call: recentCall };
  if (first) return { kind: "next", item: first };
  if (setup && !setup.essentialsComplete) return { kind: "setup" };
  return { kind: "plan" };
}

export type Maturity = "new" | "setup" | "ready" | "active" | "experienced";

/** Maturité : sert à ordonner les sections, pas à masquer une fonctionnalité. */
export function pickMaturity(input: { setup: SetupView | null; realCalls: Known<number>; agendaCount: number; sales: SalesStats | null }): Maturity {
  const calls = input.realCalls ?? 0;
  if (calls >= 5 && input.sales && input.sales.recorded >= 3) return "experienced";
  if (calls > 0 || input.agendaCount > 0) return "active";
  if (!input.setup || input.setup.essentialsComplete) return "ready";
  return input.setup.fresh ? "new" : "setup";
}

/* ---------- Dates ---------- */

const TZ = DEFAULT_TIME_ZONE;
const dayKeyFmt = new Intl.DateTimeFormat("fr-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const weekdayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long" });
const shortDayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "numeric", month: "short" });
const shortDayYearFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
const longDayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
const hourFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "numeric", hourCycle: "h23" });

/** Écart en jours calendaires (Paris) entre deux instants : 0 aujourd'hui, 1 demain, −1 hier. */
export function dayDiff(iso: string, now: Date) {
  const k = (d: Date) => {
    const [y, m, dd] = dayKeyFmt.format(d).split("-").map(Number);
    return Date.UTC(y!, m! - 1, dd!);
  };
  return Math.round((k(new Date(iso)) - k(now)) / DAY_MS);
}

/** « 14h30 » */
export const formatTime = (iso: string) => timeFmt.format(new Date(iso)).replace(":", "h");

/** « Aujourd'hui », « Demain », « Jeudi », « 23 déc. » */
export function formatDayLabel(iso: string, now: Date) {
  const diff = dayDiff(iso, now);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return "Demain";
  if (diff === -1) return "Hier";
  if (diff > 1 && diff < 7) return capitalize(weekdayFmt.format(new Date(iso)));
  const d = new Date(iso);
  return d.getUTCFullYear() === now.getUTCFullYear() ? shortDayFmt.format(d) : shortDayYearFmt.format(d);
}

/** « Aujourd'hui · 14h30 – 15h15 » */
export function formatSlot(item: Pick<AgendaItem, "startsAt" | "endsAt" | "durationMinutes">, now: Date) {
  const range = item.durationMinutes ? `${formatTime(item.startsAt)} – ${formatTime(item.endsAt)}` : formatTime(item.startsAt);
  return `${formatDayLabel(item.startsAt, now)} · ${range}`;
}

/** « Dans 45 min », « Dans 2 h », « En cours », « Demain » : le temps restant avant le début. */
export function formatCountdown(startIso: string, endIso: string, now: Date) {
  const start = new Date(startIso).getTime();
  const nowMs = now.getTime();
  if (nowMs >= start) return nowMs < new Date(endIso).getTime() ? "En cours" : "Terminé";
  const min = Math.ceil((start - nowMs) / MINUTE_MS);
  if (min < 60) return `Dans ${min} min`;
  if (dayDiff(startIso, now) === 0) {
    const h = Math.floor(min / 60);
    const rest = min % 60;
    return rest >= 5 && h < 3 ? `Dans ${h} h ${String(rest).padStart(2, "0")}` : `Dans ${h} h`;
  }
  const days = dayDiff(startIso, now);
  return days === 1 ? "Demain" : `Dans ${days} jours`;
}

export const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase("fr-FR") + s.slice(1);
export const formatLongDate = (now: Date) => capitalize(longDayFmt.format(now));

/** « Bonjour » jusqu'à 18 h (Paris), « Bonsoir » ensuite. */
export const greetingWord = (now: Date) => (Number(hourFmt.format(now)) >= 18 ? "Bonsoir" : "Bonjour");

/** Phrase d'en-tête : utile et factuelle, jamais décorative. */
export function headerSentence(input: { agenda: AgendaItem[]; setup: SetupView | null; maturity: Maturity; now: Date }) {
  const { agenda, now } = input;
  const today = agenda.filter((i) => dayDiff(i.startsAt, now) <= 0).length;
  if (today > 0) return `Tu as ${today} rendez-vous aujourd'hui.`;
  const next = agenda[0];
  if (next) {
    const diff = dayDiff(next.startsAt, now);
    const day = diff === 1 ? "demain" : diff < 7 ? weekdayFmt.format(new Date(next.startsAt)) : `le ${shortDayFmt.format(new Date(next.startsAt))}`;
    return `Ton prochain rendez-vous est ${day} à ${formatTime(next.startsAt)}.`;
  }
  if (input.maturity === "new") return "Commence par apprendre à SwayCall comment tu vends.";
  if (input.setup && !input.setup.essentialsComplete) return "Termine ta configuration pour des suggestions adaptées à ton activité.";
  return "Aucun rendez-vous planifié pour le moment.";
}

/* ---------- Montants ---------- */

const euroFmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
export const formatEuros = (n: number) => euroFmt.format(n);
export const formatPercent = (r: number) => `${Math.round(r * 100)} %`;
