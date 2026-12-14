import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Clock3,
  History,
  Package,
  PhoneCall,
  Puzzle,
  Sparkles,
  UserRound,
  Video,
} from "lucide-react";
import { CALL_STATUS_LABELS, MEETING_TYPES } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { PageContainer } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { formatDuration, formatTime, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DismissChecklistButton, ShowChecklistButton } from "./dismiss-checklist";
import { Chip, KpiTile, MEETING_TYPE_BAR, Meter, MiniBars, dayKey, lastSevenDays, splitDuration } from "./widgets";

export const metadata: Metadata = { title: "Accueil" };

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: "Europe/Paris" }).format(new Date()));
  return hour >= 18 || hour < 5 ? "Bonsoir" : "Bonjour";
}

/** Date ISO d'il y a n jours (hors rendu, pour la requête « 7 derniers jours »). */
function daysAgoIso(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

export default async function HomePage() {
  const { supabase, profile, workspaceId, user } = await requireAppContext();

  const weekAgo = daysAgoIso(7);

  const [business, offers, copilots, knowledge, calls, recentCalls, extension, prefs, preps, sugTotal, sugWeek, sugUseful, sugRated] = await Promise.all([
    supabase.from("business_profiles").select("description, ideal_customer, selling_points, common_objections, offer_summary").eq("workspace_id", workspaceId).single(),
    supabase.from("offers").select("id", { count: "exact", head: true }),
    supabase.from("copilot_profiles").select("id", { count: "exact", head: true }),
    supabase.from("knowledge_sources").select("id", { count: "exact", head: true }),
    supabase.from("calls").select("started_at, duration_seconds").neq("status", "live"),
    supabase
      .from("calls")
      .select("id, title, prospect_name, prospect_company, started_at, duration_seconds, status, transcription_mode, offers(name)")
      .order("started_at", { ascending: false })
      .limit(5),
    supabase.from("extension_sessions").select("id", { count: "exact", head: true }).is("revoked_at", null).gt("refresh_expires_at", new Date().toISOString()),
    supabase.from("user_preferences").select("hide_getting_started").eq("user_id", user.id).single(),
    // Préparations pas encore utilisées pendant un appel = rendez-vous à venir
    supabase
      .from("call_preparations")
      .select("id, title, prospect_name, prospect_company, meeting_type, objective, context, updated_at, offers(name)", { count: "exact" })
      .is("used_at", null)
      .order("updated_at", { ascending: false })
      .limit(4),
    supabase.from("suggestions").select("id", { count: "exact", head: true }),
    supabase.from("suggestions").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
    supabase.from("suggestions").select("id", { count: "exact", head: true }).eq("feedback", "useful"),
    supabase.from("suggestions").select("id", { count: "exact", head: true }).not("feedback", "is", null),
  ]);

  // Nombre de suggestions par appel récent (requête ciblée sur les 5 appels affichés)
  const recentIds = (recentCalls.data ?? []).map((c) => c.id);
  const recentSuggestions = recentIds.length
    ? await supabase.from("suggestions").select("call_id").in("call_id", recentIds)
    : { data: [] as { call_id: string }[] };
  const suggestionsByCall = new Map<string, number>();
  for (const s of recentSuggestions.data ?? []) suggestionsByCall.set(s.call_id, (suggestionsByCall.get(s.call_id) ?? 0) + 1);

  const b = business.data;
  const businessDetailed = Boolean(b && (b.description || b.ideal_customer || b.selling_points || b.common_objections));
  const callCount = calls.data?.length ?? 0;
  const totalSeconds = (calls.data ?? []).reduce((sum, c) => sum + (c.duration_seconds ?? 0), 0);

  // Activité des 7 derniers jours, calculée à partir des vrais appels
  const days = lastSevenDays();
  const callsPerDay = days.map(() => 0);
  const minutesPerDay = days.map(() => 0);
  let weekCalls = 0;
  let weekSeconds = 0;
  for (const c of calls.data ?? []) {
    const i = days.findIndex((d) => d.key === dayKey(new Date(c.started_at)));
    if (i === -1) continue;
    callsPerDay[i] += 1;
    minutesPerDay[i] += (c.duration_seconds ?? 0) / 60;
    weekCalls += 1;
    weekSeconds += c.duration_seconds ?? 0;
  }
  const time = splitDuration(totalSeconds);
  const suggestionsTotal = sugTotal.count ?? 0;
  const suggestionsWeek = sugWeek.count ?? 0;
  const rated = sugRated.count ?? 0;
  const useful = sugUseful.count ?? 0;
  const prepCount = preps.count ?? 0;
  const readyPreps = (preps.data ?? []).filter((p) => p.objective || p.context).length;
  const meetingLabel = (v: string | null) => MEETING_TYPES.find((t) => t.value === v)?.label ?? "Rendez-vous";

  const checklist = [
    { done: true, label: "Créer ton compte et ton profil", href: "/parametres" },
    { done: businessDetailed, label: "Décrire ton activité en détail", href: "/copilote/activite" },
    { done: (offers.count ?? 0) > 0, label: "Ajouter ta première offre", href: "/offres/nouvelle" },
    { done: (copilots.count ?? 0) > 0, label: "Créer un profil de copilote", href: "/copilote" },
    { done: (knowledge.count ?? 0) > 0, label: "Enrichir ta base de connaissances", href: "/connaissances" },
    { done: (extension.count ?? 0) > 0, label: "Installer et connecter l'extension", href: "/extension" },
    { done: callCount > 0, label: "Réaliser ton premier appel avec SwayCall", href: "/extension" },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  const setupDone = doneCount === checklist.length;
  // Masquée par l'utilisateur : on garde un rappel compact pour la retrouver (clic par erreur sur la croix).
  const checklistHidden = Boolean(prefs.data?.hide_getting_started);
  const showChecklist = !checklistHidden && !setupDone;
  const showChecklistReminder = checklistHidden && !setupDone;
  const setupPct = Math.round((doneCount / checklist.length) * 100);
  const extensionConnected = (extension.count ?? 0) > 0;

  const quickActions = [
    { href: "/preparation/nouvelle", label: "Préparer un appel", icon: ClipboardList },
    { href: "/offres/nouvelle", label: "Ajouter une offre", icon: Package },
    { href: "/connaissances", label: "Enrichir mes connaissances", icon: BookOpen },
    { href: "/appels", label: "Retrouver mes rendez-vous", icon: History },
  ];

  const copilotKnows = [
    { href: "/offres", label: "Offres", value: offers.count ?? 0, icon: Package },
    { href: "/connaissances", label: "Sources", value: knowledge.count ?? 0, icon: BookOpen },
    { href: "/copilote", label: "Profils", value: copilots.count ?? 0, icon: Sparkles },
  ];

  return (
    <PageContainer>
      {/* Accueil centré sur le copilote */}
      <section className="relative overflow-hidden rounded-3xl border bg-card px-6 pt-12 pb-10 shadow-sm">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(50%_100%_at_50%_0%,var(--brand-100),transparent_75%)] opacity-80" />
        <div className="pointer-events-none absolute -top-10 left-[12%] size-56 rounded-full bg-brand-50 blur-3xl" />
        <div className="pointer-events-none absolute -top-16 right-[10%] size-64 rounded-full bg-[color-mix(in_oklab,var(--accent-cyan)_25%,transparent)] blur-3xl" />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className="rounded-full bg-card/70 p-3 shadow-[0_0_0_10px_color-mix(in_oklab,var(--brand-100)_45%,transparent)]">
            <CopilotOrb size={84} state={extensionConnected ? "ready" : "idle"} />
          </div>
          <h1 className="mt-7 text-[32px] leading-[1.12] font-extrabold tracking-[-0.04em] text-balance">
            {greeting()}, {profile.first_name ?? "toi"}.
            <br />
            <span className="text-muted-foreground">Prêt à mieux vendre aujourd&apos;hui ?</span>
          </h1>
          <p className="mt-3 max-w-md text-[14.5px] text-muted-foreground">
            Ton copilote t&apos;accompagne pendant tes rendez-vous Google Meet avec les bons mots, au bon moment.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <Button asChild size="lg" className="h-11 rounded-full px-5 font-semibold">
              <Link href="/preparation/nouvelle">
                Préparer mon prochain appel <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11 rounded-full bg-card px-5 font-semibold">
              <Link href="/copilote">Configurer mon copilote</Link>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <StatusPill tone={setupPct === 100 ? "success" : "brand"}>Configuration : {setupPct} %</StatusPill>
            <StatusPill tone={extensionConnected ? "success" : "muted"}>
              {extensionConnected ? "Extension connectée" : "Extension non connectée"}
            </StatusPill>
          </div>
        </div>
      </section>

      {/* Indicateurs : uniquement des données réelles du compte */}
      <section aria-label="Tes indicateurs" className="mt-6 grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        <KpiTile
          tone="dark"
          icon={PhoneCall}
          label="Appels réalisés avec SwayCall"
          value={String(callCount)}
          badge={weekCalls > 0 ? `+${weekCalls} en 7 j` : null}
        >
          <MiniBars days={days} values={callsPerDay} tone="dark" />
        </KpiTile>
        <KpiTile icon={Clock3} label="Temps passé en rendez-vous" value={time.value} unit={time.unit} badge={weekSeconds > 0 ? `+${formatDuration(weekSeconds)} en 7 j` : null}>
          <MiniBars days={days} values={minutesPerDay} />
        </KpiTile>
        <KpiTile icon={Sparkles} label="Suggestions du copilote" value={String(suggestionsTotal)} badge={suggestionsWeek > 0 ? `+${suggestionsWeek} en 7 j` : null}>
          {rated > 0 ? (
            <Meter ratio={useful / rated} caption={`${Math.round((useful / rated) * 100)} % jugées utiles (${rated} notées)`} />
          ) : (
            <p className="text-[11.5px] font-medium text-muted-foreground">Note-les pendant l&apos;appel pour suivre ce qui t&apos;aide vraiment.</p>
          )}
        </KpiTile>
        <KpiTile icon={CalendarCheck} label="Rendez-vous préparés" value={String(prepCount)} badge={readyPreps > 0 ? `${readyPreps} prêt${readyPreps > 1 ? "s" : ""}` : null}>
          <Link href="/preparation/nouvelle" className="inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-700 hover:underline">
            Préparer le prochain <ArrowRight className="size-3.5" />
          </Link>
        </KpiTile>
      </section>

      <div className="mt-6 grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 content-start gap-6">
          {/* Rendez-vous préparés, présentés comme un planning */}
          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold">Tes prochains rendez-vous</h2>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Prépare-les ici, ton copilote les retrouve dans l&apos;extension au moment de lancer l&apos;appel.</p>
              </div>
              {prepCount > 0 ? (
                <Link href="/preparation" className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold hover:bg-secondary">
                  <ClipboardList className="size-3.5" /> Tout voir
                </Link>
              ) : (
                <span className="rounded-full border border-dashed px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground">Aperçu illustratif</span>
              )}
            </div>

            {preps.data && preps.data.length > 0 ? (
              <ul className="mt-4 grid gap-2">
                {preps.data.map((p, i) => {
                  const ready = Boolean(p.objective || p.context);
                  const who = [p.prospect_name, p.prospect_company].filter(Boolean).join(" · ");
                  return (
                    <li key={p.id}>
                      <Link
                        href={`/preparation/${p.id}`}
                        className={cn(
                          "group flex items-center gap-4 rounded-xl border px-4 py-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          i === 0 ? "border-brand-200 bg-brand-50 hover:bg-brand-100/70" : "border-transparent bg-secondary/55 hover:bg-secondary",
                        )}
                      >
                        <span className="hidden w-[92px] shrink-0 sm:block">
                          <span className="block truncate text-[13px] font-bold">{meetingLabel(p.meeting_type)}</span>
                          <span className="block truncate text-[11.5px] text-muted-foreground">{relativeTime(p.updated_at)}</span>
                        </span>
                        <span className={cn("h-9 w-1 shrink-0 rounded-full", MEETING_TYPE_BAR[p.meeting_type ?? "other"] ?? MEETING_TYPE_BAR.other)} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-bold">{p.title || who || "Rendez-vous sans titre"}</span>
                          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
                            {p.title && who && <span className="truncate">{who}</span>}
                            {p.offers?.name && <Chip icon={Package} tone={i === 0 ? "brand" : "muted"}>{p.offers.name}</Chip>}
                            {!p.title && !who && !p.offers?.name && <span>Prospect non renseigné</span>}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold",
                            ready ? "bg-card text-brand-700 shadow-xs" : "bg-warning/10 text-warning",
                          )}
                        >
                          <span className={cn("size-1.5 rounded-full", ready ? "bg-brand-500" : "bg-warning")} />
                          {ready ? "Prête" : "À compléter"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-4">
                {/* Exemples fictifs, clairement étiquetés, pour montrer à quoi ressemblera la liste */}
                <ul className="grid gap-2 opacity-60 select-none" aria-hidden>
                  {[
                    { type: "Découverte", bar: MEETING_TYPE_BAR.discovery, title: "Découverte avec ton prospect", sub: "Objectif : qualifier le besoin" },
                    { type: "Closing", bar: MEETING_TYPE_BAR.closing, title: "Closing de ton offre phare", sub: "Objectif : obtenir un oui" },
                  ].map((ex) => (
                    <li key={ex.title} className="flex items-center gap-4 rounded-xl bg-secondary/55 px-4 py-3">
                      <span className="hidden w-[92px] shrink-0 text-[13px] font-bold sm:block">{ex.type}</span>
                      <span className={cn("h-9 w-1 shrink-0 rounded-full", ex.bar)} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold">{ex.title}</span>
                        <span className="block truncate text-[12.5px] text-muted-foreground">{ex.sub}</span>
                      </span>
                      <Chip tone="outline">Exemple</Chip>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-200 bg-brand-50/60 px-4 py-3">
                  <p className="text-[13px] font-medium text-brand-900">Dis à ton copilote qui tu appelles et ce que tu veux obtenir.</p>
                  <Button asChild size="sm" className="rounded-full">
                    <Link href="/preparation/nouvelle">
                      Préparer un rendez-vous <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Derniers appels, enrichis */}
          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-bold">
                Derniers appels {callCount > 0 && <span className="ml-1 text-muted-foreground tabular-nums">({callCount})</span>}
              </h2>
              {callCount > 0 && (
                <Link href="/appels" className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold hover:bg-secondary">
                  <History className="size-3.5" /> Tout voir
                </Link>
              )}
            </div>
            {recentCalls.data && recentCalls.data.length > 0 ? (
              <ul className="mt-4 grid gap-1">
                {recentCalls.data.map((c) => {
                  const who = [c.prospect_name, c.prospect_company].filter(Boolean).join(" · ");
                  const nbSug = suggestionsByCall.get(c.id) ?? 0;
                  const live = c.status === "live";
                  return (
                    <li key={c.id}>
                      <Link
                        href={`/appels/${c.id}`}
                        className="group flex items-center gap-3.5 rounded-xl px-2 py-2.5 transition-colors outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                          <Video className="size-[18px]" />
                          {live && <span className="absolute -top-0.5 -right-0.5 size-3 animate-pulse rounded-full bg-brand-500 ring-2 ring-card" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-bold">{c.title}</span>
                          <span className="mt-1 flex min-w-0 items-center gap-1.5 overflow-hidden">
                            <Chip icon={UserRound}>{who || "Prospect non renseigné"}</Chip>
                            {c.offers?.name && <Chip icon={Package} tone="brand">{c.offers.name}</Chip>}
                            {nbSug > 0 && (
                              <Chip icon={Sparkles} tone="brand" className="shrink-0">
                                {nbSug} suggestion{nbSug > 1 ? "s" : ""}
                              </Chip>
                            )}
                            {c.transcription_mode === "demo" && <Chip tone="outline" className="shrink-0">Démo</Chip>}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span className="rounded-full bg-brand-900 px-2.5 py-1 text-[12px] font-bold text-white tabular-nums">{formatTime(c.started_at)}</span>
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            {live ? CALL_STATUS_LABELS.live : `${relativeTime(c.started_at)} · ${formatDuration(c.duration_seconds)}`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-4 flex flex-col items-center rounded-xl bg-secondary/50 px-6 py-10 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-card text-brand-600 shadow-xs ring-1 ring-brand-100">
                  <Video className="size-5" />
                </span>
                <p className="mt-4 text-[15px] font-bold">Aucun appel pour l&apos;instant</p>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {extensionConnected
                    ? "Ouvre Google Meet, puis lance ton copilote depuis l'extension SwayCall. Ton appel apparaîtra ici."
                    : "Installe l'extension Chrome pour utiliser ton copilote pendant tes rendez-vous Google Meet."}
                </p>
                <Button asChild variant="outline" className="mt-5 rounded-full bg-card">
                  <Link href={extensionConnected ? "/preparation/nouvelle" : "/extension"}>
                    {extensionConnected ? "Préparer un appel" : "Installer l'extension"}
                  </Link>
                </Button>
              </div>
            )}
          </section>
        </div>

        <aside className="grid content-start gap-6">
          {showChecklist && (
            <section className="rounded-2xl border bg-card p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-bold">Bien démarrer</h2>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {doneCount} sur {checklist.length} étapes terminées
                  </p>
                </div>
                <DismissChecklistButton />
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-100">
                <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${setupPct}%` }} />
              </div>
              <ul className="mt-4 grid gap-0.5">
                {checklist.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13.5px] transition-colors hover:bg-secondary",
                        item.done ? "text-muted-foreground line-through decoration-muted-foreground/40" : "font-semibold",
                      )}
                    >
                      {item.done ? <CircleCheck className="size-[18px] shrink-0 text-success" /> : <CircleDashed className="size-[18px] shrink-0 text-muted-foreground" />}
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {showChecklistReminder && (
            <section aria-label="Bien démarrer (masquée)" className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 shadow-xs">
              <span className="relative grid size-9 shrink-0 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle cx="18" cy="18" r="15" fill="none" strokeWidth="3.5" className="stroke-brand-100" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    className="stroke-brand-600"
                    strokeDasharray={`${(setupPct / 100) * 94.25} 94.25`}
                  />
                </svg>
                <span className="text-[10px] font-extrabold tabular-nums">{doneCount}/{checklist.length}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-bold">Bien démarrer</span>
                <span className="block text-[12px] text-muted-foreground">
                  {checklist.length - doneCount} étape{checklist.length - doneCount > 1 ? "s" : ""} restante{checklist.length - doneCount > 1 ? "s" : ""}
                </span>
              </span>
              <ShowChecklistButton />
            </section>
          )}

          {/* Ce que le copilote connaît : compteurs réels */}
          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-bold">Ton copilote connaît</h2>
              <Link href="/copilote" className="text-[12.5px] font-semibold text-primary hover:underline">
                Configurer
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {copilotKnows.map((k) => (
                <Link key={k.href} href={k.href} className="rounded-xl bg-secondary/60 px-3 py-2.5 transition-colors hover:bg-brand-50">
                  <k.icon className="size-4 text-brand-600" />
                  <span className="mt-2 block text-[20px] leading-none font-extrabold tabular-nums">{k.value}</span>
                  <span className="mt-1 block text-[11.5px] font-semibold text-muted-foreground">{k.label}</span>
                </Link>
              ))}
            </div>
            <Link
              href="/extension"
              className={cn(
                "mt-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors",
                extensionConnected ? "bg-brand-50 text-brand-800 hover:bg-brand-100" : "bg-secondary/60 hover:bg-secondary",
              )}
            >
              <Puzzle className="size-4 shrink-0" />
              <span className="flex-1">{extensionConnected ? "Extension connectée" : "Extension à installer"}</span>
              <span className={cn("size-2 rounded-full", extensionConnected ? "bg-brand-500" : "bg-muted-foreground/40")} />
            </Link>
          </section>

          <section className="rounded-2xl border bg-card p-2 shadow-xs">
            <h2 className="px-3 pt-3 pb-1 text-[12px] font-semibold text-muted-foreground">Raccourcis</h2>
            <ul>
              {quickActions.map((a) => (
                <li key={a.href}>
                  <Link href={a.href} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors hover:bg-secondary">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                      <a.icon className="size-4" />
                    </span>
                    <span className="flex-1">{a.label}</span>
                    <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </PageContainer>
  );
}

function StatusPill({ tone, children }: { tone: "success" | "brand" | "muted"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold",
        tone === "success" && "border-success/25 bg-success/5 text-success",
        tone === "brand" && "border-brand-200 bg-brand-50 text-brand-700",
        tone === "muted" && "bg-secondary text-muted-foreground",
      )}
    >
      <span className={cn("size-1.5 rounded-full", tone === "success" ? "bg-success" : tone === "brand" ? "bg-brand-500" : "bg-muted-foreground/50")} />
      {children}
    </span>
  );
}
