import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CircleCheck,
  CircleDashed,
  ClipboardList,
  History,
  Package,
  PhoneCall,
  Puzzle,
  Sparkles,
} from "lucide-react";
import { CALL_STATUS_LABELS } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { PageContainer } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DismissChecklistButton } from "./dismiss-checklist";

export const metadata: Metadata = { title: "Accueil" };

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: "Europe/Paris" }).format(new Date()));
  return hour >= 18 || hour < 5 ? "Bonsoir" : "Bonjour";
}

export default async function HomePage() {
  const { supabase, profile, workspaceId, user } = await requireAppContext();

  const [business, offers, copilots, knowledge, calls, recentCalls, extension, prefs] = await Promise.all([
    supabase.from("business_profiles").select("description, ideal_customer, selling_points, common_objections, offer_summary").eq("workspace_id", workspaceId).single(),
    supabase.from("offers").select("id", { count: "exact", head: true }),
    supabase.from("copilot_profiles").select("id", { count: "exact", head: true }),
    supabase.from("knowledge_sources").select("id", { count: "exact", head: true }),
    supabase.from("calls").select("duration_seconds").neq("status", "live"),
    supabase
      .from("calls")
      .select("id, title, prospect_name, prospect_company, started_at, duration_seconds, status, transcription_mode")
      .order("started_at", { ascending: false })
      .limit(5),
    supabase.from("extension_sessions").select("id", { count: "exact", head: true }).is("revoked_at", null).gt("refresh_expires_at", new Date().toISOString()),
    supabase.from("user_preferences").select("hide_getting_started").eq("user_id", user.id).single(),
  ]);

  const b = business.data;
  const businessDetailed = Boolean(b && (b.description || b.ideal_customer || b.selling_points || b.common_objections));
  const callCount = calls.data?.length ?? 0;
  const totalSeconds = (calls.data ?? []).reduce((sum, c) => sum + (c.duration_seconds ?? 0), 0);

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
  const showChecklist = !prefs.data?.hide_getting_started && doneCount < checklist.length;
  const setupPct = Math.round((doneCount / checklist.length) * 100);
  const extensionConnected = (extension.count ?? 0) > 0;

  const quickActions = [
    { href: "/preparation/nouvelle", label: "Préparer mon prochain appel", icon: ClipboardList },
    { href: "/copilote", label: "Configurer mon copilote", icon: Sparkles },
    { href: "/offres/nouvelle", label: "Ajouter une offre", icon: Package },
    { href: "/connaissances", label: "Enrichir mes connaissances", icon: BookOpen },
    { href: "/extension", label: extensionConnected ? "Gérer l'extension" : "Installer l'extension", icon: Puzzle },
    { href: "/appels", label: "Retrouver mes rendez-vous", icon: History },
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

      <div className="mt-6 grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-6">
          <section>
            <h2 className="mb-3 text-[15px] font-bold">Actions rapides</h2>
            <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3">
              {quickActions.map((a) => (
                <Link
                  key={a.href + a.label}
                  href={a.href}
                  className="group relative flex min-h-[104px] flex-col justify-between gap-3 overflow-hidden rounded-2xl border bg-card p-4 shadow-xs transition-all outline-none hover:-translate-y-px hover:border-brand-200 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="pointer-events-none absolute -top-8 -right-6 size-28 rounded-full bg-brand-100/70 blur-2xl transition-opacity group-hover:opacity-100 opacity-70" />
                  <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500 text-white shadow-sm">
                    <a.icon className="size-[18px]" />
                  </span>
                  <span className="relative flex items-end justify-between gap-2 text-[13.5px] leading-snug font-semibold">
                    {a.label}
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border bg-card shadow-xs">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h2 className="text-[15px] font-bold">Derniers appels</h2>
              {callCount > 0 && (
                <Link href="/appels" className="text-[13px] font-semibold text-primary hover:underline">
                  Tout voir
                </Link>
              )}
            </div>
            {recentCalls.data && recentCalls.data.length > 0 ? (
              <ul className="divide-y">
                {recentCalls.data.map((c) => (
                  <li key={c.id}>
                    <Link href={`/appels/${c.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-secondary/50">
                      <span className="grid size-9 place-items-center rounded-full bg-secondary text-muted-foreground">
                        <PhoneCall className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{c.title}</span>
                        <span className="block truncate text-[12.5px] text-muted-foreground">
                          {[c.prospect_name, c.prospect_company].filter(Boolean).join(" · ") || "Prospect non renseigné"}
                        </span>
                      </span>
                      <span className="hidden text-right text-[12.5px] text-muted-foreground sm:block">
                        <span className="block">{formatDateTime(c.started_at)}</span>
                        <span className="block">
                          {c.status === "live" ? CALL_STATUS_LABELS.live : formatDuration(c.duration_seconds)}
                          {c.transcription_mode === "demo" && " · démo"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="grid size-11 place-items-center rounded-xl border bg-card shadow-xs">
                  <PhoneCall className="size-5 text-brand-600" />
                </span>
                <p className="mt-4 text-[15px] font-bold">Aucun appel pour l&apos;instant</p>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {extensionConnected
                    ? "Ouvre Google Meet, puis lance ton copilote depuis l'extension SwayCall. Ton appel apparaîtra ici."
                    : "Installe l'extension Chrome pour utiliser ton copilote pendant tes rendez-vous Google Meet."}
                </p>
                <Button asChild variant="outline" className="mt-5">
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

          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <h2 className="text-[15px] font-bold">Ton activité</h2>
            {callCount > 0 ? (
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="text-[12px] font-semibold text-muted-foreground">Appels terminés</dt>
                  <dd className="mt-1 text-[22px] font-extrabold tabular-nums">{callCount}</dd>
                </div>
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="text-[12px] font-semibold text-muted-foreground">Temps en rendez-vous</dt>
                  <dd className="mt-1 text-[22px] font-extrabold tabular-nums">{formatDuration(totalSeconds)}</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                Tes indicateurs apparaîtront ici après tes premiers appels.
              </p>
            )}
            <Link href="/performances" className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
              Voir ce qui arrive <ArrowRight className="size-3.5" />
            </Link>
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
