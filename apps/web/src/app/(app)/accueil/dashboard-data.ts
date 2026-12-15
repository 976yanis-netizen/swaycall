import "server-only";
import type { AppContext } from "@/lib/server/session";
import { logError } from "@/lib/server/log";

/** Lecture des données de l'accueil, strictement côté serveur. Les règles de rendu sont dans home-rules.ts. */
import {
  CALL_LIMIT,
  DAY_MS,
  PREP_LIMIT,
  PROGRESS_WINDOW_DAYS,
  clean,
  countTrend,
  formatMinutes,
  joinDot,
  meetingLabel,
  pickHero,
  pickNextStep,
  type CallRow,
  type HomeView,
  type Known,
  type Metric,
  type Period,
  type PreparationRow,
  type PriorityInput,
  type SetupStep,
} from "./home-rules";

/* ---------- Lecture ---------- */

type Supabase = AppContext["supabase"];

/** Compte exact : `null` si la lecture a échoué ou n'a pas renvoyé de compte. */
function exactCount(scope: string, res: { count: number | null; error: unknown }): Known<number> {
  if (res.error) {
    logError(`accueil.${scope}`, res.error);
    return null;
  }
  return res.count ?? null;
}

export async function loadHomeView(ctx: AppContext, period: Period): Promise<HomeView> {
  const { supabase, user, profile, workspaceId } = ctx;
  // Un seul instant de référence par rendu.
  const now = new Date();
  const nowIso = now.toISOString();
  const curStart = new Date(now.getTime() - period * DAY_MS).toISOString();
  const prevStart = new Date(now.getTime() - 2 * period * DAY_MS).toISOString();
  const progressStart = new Date(now.getTime() - PROGRESS_WINDOW_DAYS * DAY_MS).toISOString();

  const realCalls = (s: Supabase) =>
    s.from("calls").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("status", "completed").eq("transcription_mode", "openai");

  // Suggestions réelles des appels réels terminés sur 30 jours, jointes à leur appel.
  const ratedSuggestions = () =>
    supabase
      .from("suggestions")
      .select("id, calls!inner(id)", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("engine", "openai")
      .eq("calls.workspace_id", workspaceId)
      .eq("calls.status", "completed")
      .eq("calls.transcription_mode", "openai")
      .gte("calls.started_at", progressStart)
      .lt("calls.started_at", nowIso);

  const [
    rdvCur,
    rdvPrev,
    realAllTime,
    anyCompleted,
    trialCompleted,
    lastReal,
    session,
    preps,
    recent,
    business,
    offers,
    copilots,
    knowledge,
    prefs,
    rated,
    useful,
  ] = await Promise.all([
    realCalls(supabase).gte("started_at", curStart).lt("started_at", nowIso),
    realCalls(supabase).gte("started_at", prevStart).lt("started_at", curStart),
    realCalls(supabase),
    supabase.from("calls").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("status", "completed"),
    supabase
      .from("calls")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "completed")
      .in("transcription_mode", ["openai", "demo"]),
    supabase
      .from("calls")
      .select("id, prospect_name, prospect_company, ended_at")
      .eq("workspace_id", workspaceId)
      .eq("status", "completed")
      .eq("transcription_mode", "openai")
      .not("ended_at", "is", null)
      .order("ended_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(1),
    supabase
      .from("extension_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("workspace_id", workspaceId)
      .is("revoked_at", null)
      .gt("refresh_expires_at", nowIso),
    supabase
      .from("call_preparations")
      .select("id, title, prospect_name, prospect_company, meeting_type, objective, context, updated_at")
      .eq("workspace_id", workspaceId)
      .is("used_at", null)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PREP_LIMIT),
    supabase
      .from("calls")
      .select("id, title, prospect_name, prospect_company, meeting_type, started_at, duration_seconds, status, transcription_mode, suggestion_mode")
      .eq("workspace_id", workspaceId)
      .order("started_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(CALL_LIMIT),
    supabase
      .from("business_profiles")
      .select("description, ideal_customer, selling_points, common_objections")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    supabase.from("offers").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("copilot_profiles").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("knowledge_sources").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("user_preferences").select("hide_getting_started").eq("user_id", user.id).maybeSingle(),
    ratedSuggestions().in("feedback", ["useful", "not_useful"]),
    ratedSuggestions().eq("feedback", "useful"),
  ]);

  /* --- Bandeau commercial --- */
  const rdvCurrent = exactCount("rdv_courant", rdvCur);
  const rdvPrevious = exactCount("rdv_precedent", rdvPrev);
  // Sans aucun rendez-vous sur les deux périodes, une variation « stable » n'apporterait rien.
  const rdvTrend = rdvCurrent !== null && rdvPrevious !== null && rdvCurrent + rdvPrevious > 0 ? countTrend(rdvCurrent, rdvPrevious, ["appel", "appels"]) : null;

  // Aucune source vérifiée ne porte encore les signatures, montants et issues de vente : emplacements indisponibles.
  const metrics: Metric[] = [
    { key: "ca", label: "CA signé", state: "unavailable" },
    { key: "contrats", label: "Contrats signés", state: "unavailable" },
    { key: "closing", label: "Taux de closing", state: "unavailable" },
    rdvCurrent === null
      ? { key: "rdv", label: "Rendez-vous", state: "unavailable" }
      : { key: "rdv", label: "Rendez-vous", state: "value", display: new Intl.NumberFormat("fr-FR").format(rdvCurrent), trend: rdvTrend },
  ];

  /* --- Activation et session --- */
  const realCompleted = exactCount("appels_reels", realAllTime);
  const anyCompletedCount = exactCount("appels_termines", anyCompleted);
  const trialCount = exactCount("essais", trialCompleted);
  const sessionCount = exactCount("session_extension", session);
  const extensionSession: Known<boolean> = sessionCount === null ? null : sessionCount > 0;

  /* --- Préparations --- */
  let prepRows: PreparationRow[] | null = null;
  if (preps.error) logError("accueil.preparations", preps.error);
  else
    prepRows = (preps.data ?? []).map((p) => {
      const identity = joinDot([clean(p.prospect_name), clean(p.prospect_company)]);
      const title = clean(p.title);
      const objective = clean(p.objective);
      return {
        id: p.id,
        name: identity || title || "Préparation sans titre",
        // Le titre n'est repris en ligne secondaire que s'il ne sert pas déjà de nom.
        meta: joinDot([meetingLabel(p.meeting_type), identity ? title : null]) || null,
        objective,
        ready: Boolean(objective || clean(p.context)),
      };
    });

  /* --- Historique --- */
  let callRows: CallRow[] | null = null;
  let hasDemoInList = false;
  if (recent.error) logError("accueil.appels_recents", recent.error);
  else
    callRows = (recent.data ?? []).map((c) => {
      const prospect = clean(c.prospect_name);
      const identity = joinDot([prospect, clean(c.prospect_company)]);
      const demo = c.transcription_mode === "demo";
      if (demo) hasDemoInList = true;
      const duration = c.duration_seconds != null && c.duration_seconds > 0 ? formatMinutes(c.duration_seconds) : null;
      return {
        id: c.id,
        name: identity || clean(c.title) || "Rendez-vous",
        initial: prospect ? prospect.charAt(0).toLocaleUpperCase("fr-FR") : null,
        meta: joinDot([
          meetingLabel(c.meeting_type),
          duration,
          demo ? "Démo" : null,
          !demo && c.transcription_mode === "openai" && c.suggestion_mode === "demo" ? "Suggestions simulées" : null,
        ]),
        startedAt: c.started_at,
        // `completed` n'est pas affiché : il ne dit rien du résultat de la vente.
        status: c.status === "completed" ? null : c.status,
      };
    });

  /* --- Transcription récente (dernier appel réel terminé dans les 24 h) --- */
  let recentTranscript: PriorityInput["recentTranscript"] = null;
  if (lastReal.error) logError("accueil.dernier_appel", lastReal.error);
  const last = lastReal.data?.[0];
  if (last?.ended_at && now.getTime() - new Date(last.ended_at).getTime() <= DAY_MS && now.getTime() >= new Date(last.ended_at).getTime()) {
    const seg = await supabase.from("transcript_segments").select("id").eq("call_id", last.id).eq("workspace_id", workspaceId).eq("is_demo", false).limit(1);
    if (seg.error) logError("accueil.segments", seg.error);
    else if ((seg.data ?? []).length > 0) {
      recentTranscript = { callId: last.id, who: joinDot([clean(last.prospect_name), clean(last.prospect_company)]) || null };
    }
  }

  const hero = pickHero({ realCompleted, session: extensionSession, recentTranscript, preparations: prepRows });

  /* --- Salutation --- */
  const firstName = clean(profile.first_name);
  const onboardedAt = profile.onboarding_completed_at ? new Date(profile.onboarding_completed_at).getTime() : null;
  const justOnboarded =
    onboardedAt !== null &&
    now.getTime() - onboardedAt <= DAY_MS &&
    anyCompletedCount === 0 &&
    prepRows !== null &&
    prepRows.length === 0;
  const greeting = `${justOnboarded ? "Bienvenue" : "Bon retour"}${firstName ? `, ${firstName}` : ""}.`;

  /* --- Progression --- */
  let progress: HomeView["progress"] = null;
  if (realCompleted !== null && realCompleted > 0) {
    const ratedCount = exactCount("evaluations", rated);
    const usefulCount = exactCount("evaluations_utiles", useful);
    progress =
      ratedCount === null || usefulCount === null || usefulCount > ratedCount
        ? { state: "error" }
        : { state: "ok", useful: usefulCount, rated: ratedCount };
  }

  /* --- Configuration --- */
  if (business.error) logError("accueil.profil_activite", business.error);
  const b = business.data;
  const businessDone: Known<boolean> = business.error
    ? null
    : Boolean(b && [b.description, b.ideal_customer, b.selling_points, b.common_objections].some((v) => clean(v)));
  const atLeastOne = (scope: string, res: { count: number | null; error: unknown }): Known<boolean> => {
    const n = exactCount(scope, res);
    return n === null ? null : n > 0;
  };
  const steps: SetupStep[] = [
    { key: "compte", label: "Créer ton compte et ton profil", href: "/parametres", done: true },
    { key: "extension", label: "Installer et connecter l'extension", href: "/extension", done: extensionSession },
    { key: "activite", label: "Décrire ton activité en détail", href: "/copilote/activite", done: businessDone },
    { key: "copilote", label: "Créer un profil de copilote", href: "/copilote", done: atLeastOne("copilotes", copilots) },
    { key: "offre", label: "Ajouter ta première offre", href: "/offres/nouvelle", done: atLeastOne("offres", offers) },
    { key: "connaissances", label: "Enrichir ta base de connaissances", href: "/connaissances", done: atLeastOne("connaissances", knowledge) },
    { key: "essai", label: "Essayer le copilote en appel", href: "/extension", done: trialCount === null ? null : trialCount > 0 },
  ];
  const determinate = steps.every((s) => s.done !== null);
  const doneCount = steps.filter((s) => s.done === true).length;
  if (prefs.error) logError("accueil.preferences", prefs.error);
  const setup: HomeView["setup"] =
    determinate && doneCount === steps.length
      ? null
      : { hidden: Boolean(prefs.data?.hide_getting_started), steps, nextStep: pickNextStep(steps, hero.action.href), determinate, doneCount };

  /* --- Note du bandeau --- */
  const notes = ["Données commerciales indisponibles."];
  if (rdvTrend) notes.push("Rendez-vous comparés à la période précédente.");
  if (hasDemoInList) notes.push("Les appels de démonstration sont exclus du total.");

  return {
    now: nowIso,
    period,
    metrics,
    reportNote: notes.join(" "),
    greeting,
    sentence: hero.sentence,
    action: hero.action,
    preparations: prepRows === null ? { state: "error" } : { state: "ok", rows: prepRows },
    calls: callRows === null ? { state: "error" } : { state: "ok", rows: callRows },
    extensionSession,
    progress,
    setup,
  };
}
