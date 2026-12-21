import "server-only";
import type { AppContext } from "@/lib/server/session";
import { logError } from "@/lib/server/log";
import {
  AGENDA_WINDOW_DAYS,
  DAY_MS,
  RECENT_CALLS_LIMIT,
  SALES_WINDOW_DAYS,
  buildAgenda,
  buildSetup,
  clean,
  computeSales,
  greetingWord,
  headerSentence,
  pickFocus,
  pickMaturity,
  pickRecentCall,
  toCallRow,
  type AgendaItem,
  type CallInput,
  type CallRow,
  type EventInput,
  type Focus,
  type Known,
  type Maturity,
  type PrepInput,
  type SalesStats,
  type SetupView,
} from "./home-rules";

/** Lecture des données de l'accueil, strictement côté serveur (RLS + filtre explicite sur l'espace). */

export type ActivityStats = { calls: number; seconds: number; won: Known<number>; suggestions: Known<number>; preparations: Known<number> };

/** Périodes proposées pour « Ton activité ». */
export const ACTIVITY_PERIODS = [7, 30, 90] as const;
export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number];

export type HomeView = {
  now: string;
  greeting: string;
  sentence: string;
  maturity: Maturity;
  focus: Focus;
  agenda: { state: "error" } | { state: "ok"; items: AgendaItem[] };
  calls: { state: "error" } | { state: "ok"; rows: CallRow[] };
  setup: (SetupView & { hidden: boolean }) | null;
  activityDays: ActivityPeriod;
  activity: { state: "error" } | ({ state: "ok" } & ActivityStats);
  sales: null | { state: "error" } | { state: "ok"; stats: SalesStats; pending: { count: number; firstId: string | null } };
  progress: null | { useful: number; rated: number };
  extension: Known<boolean>;
  unreadNotifications: number;
};

function exactCount(scope: string, res: { count: number | null; error: unknown }): Known<number> {
  if (res.error) {
    logError(`accueil.${scope}`, res.error);
    return null;
  }
  return res.count ?? null;
}

export async function loadHomeView(ctx: AppContext, activityDays: ActivityPeriod = 30): Promise<HomeView> {
  const { supabase, user, profile, workspaceId } = ctx;
  const now = new Date();
  const nowIso = now.toISOString();
  const ago = (days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();
  // Les rendez-vous en cours (commencés depuis moins de 12 h) restent dans l'agenda.
  const agendaFrom = new Date(now.getTime() - 12 * 3_600_000).toISOString();
  const agendaTo = new Date(now.getTime() + AGENDA_WINDOW_DAYS * DAY_MS).toISOString();

  const realCalls = () =>
    supabase.from("calls").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("status", "completed").eq("transcription_mode", "openai");

  const [
    realAllTime,
    trials,
    session,
    business,
    offers,
    knowledge,
    prefs,
    preps,
    events,
    recent,
    activityCalls,
    activitySuggestions,
    activityPreps,
    salesRows,
    pendingRows,
    rated,
    useful,
    wonInPeriod,
    unread,
  ] = await Promise.all([
    realCalls(),
    supabase.from("calls").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("status", "completed").in("transcription_mode", ["openai", "demo"]),
    supabase
      .from("extension_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("workspace_id", workspaceId)
      .is("revoked_at", null)
      .gt("refresh_expires_at", nowIso),
    supabase.from("business_profiles").select("description, ideal_customer, selling_points, common_objections").eq("workspace_id", workspaceId).maybeSingle(),
    supabase
      .from("offers")
      .select("id, description, benefits, ideal_customer, selling_points, differentiators, price_label, objections")
      .eq("workspace_id", workspaceId)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase.from("knowledge_sources").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("user_preferences").select("hide_getting_started").eq("user_id", user.id).maybeSingle(),
    // Préparations non encore utilisées : planifiées dans la fenêtre, ou liées à un événement d'agenda.
    supabase
      .from("call_preparations")
      .select(
        "id, title, prospect_name, prospect_company, meeting_type, objective, context, known_info, notes, objections_to_anticipate, offer_id, scheduled_at, duration_minutes, meeting_url, calendar_event_id, used_at",
      )
      .eq("workspace_id", workspaceId)
      .is("used_at", null)
      .or(`and(scheduled_at.gte.${agendaFrom},scheduled_at.lte.${agendaTo}),calendar_event_id.not.is.null`)
      .order("scheduled_at", { ascending: true, nullsFirst: false })
      .limit(60),
    supabase
      .from("calendar_events")
      .select("id, provider, ical_uid, status, title, starts_at, ends_at, all_day, meeting_url, platform, attendees, is_private, classification, prospect_name, prospect_company")
      .eq("workspace_id", workspaceId)
      .gte("starts_at", agendaFrom)
      .lte("starts_at", agendaTo)
      .order("starts_at", { ascending: true })
      .limit(100),
    supabase
      .from("calls")
      .select("id, title, prospect_name, prospect_company, meeting_type, started_at, ended_at, duration_seconds, status, transcription_mode, outcome, outcome_amount")
      .eq("workspace_id", workspaceId)
      .order("started_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(RECENT_CALLS_LIMIT),
    supabase
      .from("calls")
      .select("duration_seconds")
      .eq("workspace_id", workspaceId)
      .eq("status", "completed")
      .eq("transcription_mode", "openai")
      .gte("started_at", ago(activityDays))
      .limit(2000),
    supabase
      .from("suggestions")
      .select("id, calls!inner(id)", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("engine", "openai")
      .eq("calls.workspace_id", workspaceId)
      .eq("calls.transcription_mode", "openai")
      .gte("calls.started_at", ago(activityDays)),
    supabase.from("call_preparations").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).gte("created_at", ago(activityDays)),
    supabase
      .from("calls")
      .select("outcome, outcome_amount")
      .eq("workspace_id", workspaceId)
      .eq("transcription_mode", "openai")
      .not("outcome", "is", null)
      .gte("started_at", ago(SALES_WINDOW_DAYS))
      .limit(5000),
    supabase
      .from("calls")
      .select("id", { count: "exact" })
      .eq("workspace_id", workspaceId)
      .eq("transcription_mode", "openai")
      .eq("status", "completed")
      .is("outcome", null)
      .gte("started_at", ago(SALES_WINDOW_DAYS))
      .order("started_at", { ascending: false })
      .limit(1),
    supabase
      .from("suggestions")
      .select("id, calls!inner(id)", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("engine", "openai")
      .eq("calls.workspace_id", workspaceId)
      .gte("calls.started_at", ago(30))
      .in("feedback", ["useful", "not_useful"]),
    supabase
      .from("suggestions")
      .select("id, calls!inner(id)", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("engine", "openai")
      .eq("calls.workspace_id", workspaceId)
      .gte("calls.started_at", ago(30))
      .eq("feedback", "useful"),
    supabase
      .from("calls")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("transcription_mode", "openai")
      .eq("outcome", "won")
      .gte("started_at", ago(activityDays)),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
  ]);

  /* --- Configuration --- */
  if (business.error) logError("accueil.profil_activite", business.error);
  if (offers.error) logError("accueil.offres", offers.error);
  if (prefs.error) logError("accueil.preferences", prefs.error);
  const sessionCount = exactCount("session_extension", session);
  const extension: Known<boolean> = sessionCount === null ? null : sessionCount > 0;
  const setupBase = buildSetup({
    business: business.error ? null : (business.data ?? null),
    offers: offers.error ? null : (offers.data ?? []),
    knowledgeCount: exactCount("connaissances", knowledge),
    extension,
    trialCount: exactCount("essais", trials),
  });
  const setup = setupBase ? { ...setupBase, hidden: Boolean(prefs.data?.hide_getting_started) } : null;

  /* --- Agenda --- */
  let agendaItems: AgendaItem[] | null = null;
  if (preps.error) logError("accueil.agenda_preparations", preps.error);
  if (events.error) logError("accueil.agenda_evenements", events.error);
  if (!preps.error && !events.error) {
    agendaItems = buildAgenda((preps.data ?? []) as PrepInput[], (events.data ?? []) as EventInput[], now);
  }

  /* --- Appels récents --- */
  let callInputs: CallInput[] | null = null;
  if (recent.error) logError("accueil.appels_recents", recent.error);
  else callInputs = (recent.data ?? []).map((c) => ({ ...c, outcome_amount: c.outcome_amount === null ? null : Number(c.outcome_amount) })) as CallInput[];

  const realCompleted = exactCount("appels_reels", realAllTime);

  /* --- Activité (période choisie, appels réels) : affichée dès le départ, zéro compris --- */
  let activity: HomeView["activity"];
  if (activityCalls.error) {
    logError("accueil.activite", activityCalls.error);
    activity = { state: "error" };
  } else {
    const rows = activityCalls.data ?? [];
    activity = {
      state: "ok",
      calls: rows.length,
      seconds: rows.reduce((s, r) => s + (r.duration_seconds ?? 0), 0),
      won: exactCount("activite_contrats", wonInPeriod),
      suggestions: exactCount("activite_suggestions", activitySuggestions),
      preparations: exactCount("activite_preparations", activityPreps),
    };
  }

  /* --- Résultats commerciaux (90 jours) --- */
  let sales: HomeView["sales"] = null;
  if (salesRows.error || pendingRows.error) {
    logError("accueil.ventes", salesRows.error ?? pendingRows.error);
    if (realCompleted !== 0) sales = { state: "error" };
  } else {
    const stats = computeSales((salesRows.data ?? []) as { outcome: CallInput["outcome"]; outcome_amount: number | null }[]);
    const pendingCount = pendingRows.count ?? 0;
    if (stats.recorded > 0 || pendingCount > 0) sales = { state: "ok", stats, pending: { count: pendingCount, firstId: pendingRows.data?.[0]?.id ?? null } };
  }

  /* --- Progression (évaluations des suggestions) --- */
  const ratedCount = exactCount("evaluations", rated);
  const usefulCount = exactCount("evaluations_utiles", useful);
  const progress = ratedCount && usefulCount !== null && usefulCount <= ratedCount ? { useful: usefulCount, rated: ratedCount } : null;

  /* --- Priorités --- */
  const agendaList = agendaItems ?? [];
  const recentCall = callInputs ? pickRecentCall(callInputs, now) : null;
  const focus = pickFocus({ agenda: agendaList, recentCall, setup: setupBase, now });
  const maturity = pickMaturity({ setup: setupBase, realCalls: realCompleted, agendaCount: agendaList.length, sales: sales?.state === "ok" ? sales.stats : null });

  const firstName = clean(profile.first_name);
  const onboardedAt = profile.onboarding_completed_at ? new Date(profile.onboarding_completed_at).getTime() : null;
  const justOnboarded = onboardedAt !== null && now.getTime() - onboardedAt <= DAY_MS && maturity === "new";
  const greeting = `${justOnboarded ? "Bienvenue" : greetingWord(now)}${firstName ? `, ${firstName}` : ""}.`;

  return {
    now: nowIso,
    greeting,
    sentence: headerSentence({ agenda: agendaList, setup: setupBase, maturity, now }),
    maturity,
    focus,
    agenda: agendaItems === null ? { state: "error" } : { state: "ok", items: agendaItems },
    calls: callInputs === null ? { state: "error" } : { state: "ok", rows: callInputs.map(toCallRow) },
    setup,
    activity,
    sales,
    progress,
    extension,
    activityDays,
    unreadNotifications: exactCount("notifications", unread) ?? 0,
  };
}
