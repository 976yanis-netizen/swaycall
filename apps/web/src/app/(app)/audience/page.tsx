import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartColumn } from "lucide-react";
import { requireAppContext } from "@/lib/server/session";
import { isAppAdmin } from "@/lib/server/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { logError } from "@/lib/server/log";
import { EmptyState, PageContainer, PageHeader, Section } from "@/components/app/page";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AutoRefresh } from "./auto-refresh";
import { DailyChart } from "./daily-chart";
import { LiveSection } from "./live";

export const metadata: Metadata = { title: "Audience du site" };

const PERIODS = [7, 30, 90] as const;

/** Forme renvoyée par la fonction SQL site_stats. */
interface SiteStats {
  visitors: number;
  views: number;
  clicks: number;
  signups: number;
  home: number;
  home_then_waitlist: number;
  home_then_signup: number;
  mobile: number;
  first_event_at: string | null;
  daily: { day: string; visitors: number }[];
  buttons: { label: string; zone: string | null; clicks: number; visitors: number }[];
  sources: { source: string; visitors: number; signups: number }[];
}

const clock = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const nowLabel = () => clock.format(new Date());
const nowMs = () => Date.now();
const nf = new Intl.NumberFormat("fr-FR");
const pct = (n: number, total: number) => new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 }).format(n / total);

function Tile({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-xs">
      <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
      <p className="mt-2 text-[30px] leading-tight font-extrabold tracking-tight">{nf.format(value)}</p>
      <p className="mt-1 text-[12.5px] text-muted-foreground">{note}</p>
    </div>
  );
}

const th = "pb-2 text-left text-[12.5px] font-semibold text-muted-foreground";
const num = "text-right tabular-nums";

/** Tableau de bord interne : réservé aux comptes de app_admins, introuvable pour les autres. */
export default async function AudiencePage({ searchParams }: PageProps<"/audience">) {
  const { user } = await requireAppContext();
  if (!(await isAppAdmin(user.id))) notFound();

  const sp = await searchParams;
  const days = PERIODS.find((p) => String(p) === sp.jours) ?? 30;
  const admin = createAdminClient();
  const [statsRes, waitRes] = await Promise.all([
    admin.rpc("site_stats", { p_days: days }),
    admin.from("waitlist_entries").select("email, created_at, invited_at", { count: "exact" }).order("created_at", { ascending: false }).limit(10),
  ]);
  if (statsRes.error) logError("audience.stats", statsRes.error);
  if (waitRes.error) logError("audience.attente", waitRes.error);
  const stats = statsRes.error ? null : (statsRes.data as unknown as SiteStats);
  const waiting = waitRes.data ?? [];

  return (
    <PageContainer>
      <PageHeader
        title="Audience du site"
        description="Visites et clics sur app.swaycall.fr, hors comptes connectés."
        actions={
          <>
            <AutoRefresh updatedAt={nowLabel()} />
            <nav aria-label="Période" className="flex gap-1 rounded-xl border bg-card p-1">
              {PERIODS.map((p) => (
                <Link
                  key={p}
                  href={`/audience?jours=${p}`}
                  aria-current={p === days ? "page" : undefined}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors",
                    p === days ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p} jours
                </Link>
              ))}
            </nav>
          </>
        }
      />

      {!stats ? (
        <p className="rounded-2xl border bg-card p-5 text-[13.5px] text-muted-foreground">Les chiffres n&apos;ont pas pu être chargés. Recharge la page dans un instant.</p>
      ) : (
        <div className="grid gap-6">
          <LiveSection admin={admin} now={nowMs()} />
          {!stats.first_event_at ? (
            <EmptyState icon={ChartColumn} title="Aucune visite mesurée pour l'instant" description="Les visites et les clics apparaîtront ici dès le prochain passage sur le site." />
          ) : (
            <>
              <section aria-label="Chiffres clés" className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-4">
                <Tile label="Visiteurs" value={stats.visitors} note={stats.visitors ? `${pct(stats.mobile, stats.visitors)} sur mobile` : "Aucun sur la période"} />
                <Tile label="Pages vues" value={stats.views} note="Accueil et page d'inscription" />
                <Tile label="Clics" value={stats.clicks} note="Boutons, liens et questions" />
                <Tile label="Inscriptions" value={stats.signups} note="Adresses ajoutées à la liste d'attente" />
              </section>

              <Section title="Visiteurs par jour" description="Une personne qui revient un autre jour est comptée de nouveau.">
                <DailyChart data={stats.daily} />
              </Section>

              <Section title="De la visite à l'inscription" description="Visiteurs de la page d'accueil qui vont au bout le même jour.">
                {stats.home === 0 ? (
                  <p className="text-[13.5px] text-muted-foreground">Aucune visite de l&apos;accueil sur cette période.</p>
                ) : (
                  <ol className="grid gap-4">
                    {[
                      { label: "Voient la page d'accueil", n: stats.home },
                      { label: "Ouvrent la page d'inscription", n: stats.home_then_waitlist },
                      { label: "Envoient le formulaire", n: stats.home_then_signup },
                    ].map((s) => (
                      <li key={s.label}>
                        <div className="flex items-baseline justify-between gap-4 text-[13.5px]">
                          <span className="font-semibold">{s.label}</span>
                          <span className="text-muted-foreground tabular-nums">
                            <span className="font-bold text-foreground">{nf.format(s.n)}</span> · {pct(s.n, stats.home)}
                          </span>
                        </div>
                        <div aria-hidden="true" className="mt-1.5 h-2 rounded-full bg-secondary">
                          <div className="h-full rounded-full bg-brand-600" style={{ width: `${(s.n / stats.home) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </Section>

              <div className="grid items-start gap-6 @4xl:grid-cols-2">
                <Section title="Boutons les plus cliqués">
                  {stats.buttons.length === 0 ? (
                    <p className="text-[13.5px] text-muted-foreground">Aucun clic sur cette période.</p>
                  ) : (
                    <table className="w-full text-[13.5px]">
                      <thead>
                        <tr>
                          <th className={th}>Bouton</th>
                          <th className={cn(th, num)}>Visiteurs</th>
                          <th className={cn(th, num, "pl-4")}>Clics</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.buttons.map((b) => (
                          <tr key={`${b.zone}-${b.label}`} className="border-t align-top">
                            <td className="py-2.5 pr-4">
                              <span className="font-semibold break-words">{b.label}</span>
                              {b.zone && <span className="block text-[12.5px] text-muted-foreground">{b.zone}</span>}
                            </td>
                            <td className={cn(num, "py-2.5")}>{nf.format(b.visitors)}</td>
                            <td className={cn(num, "py-2.5 pl-4 font-bold")}>{nf.format(b.clicks)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </Section>

                <Section title="Provenance">
                  {stats.sources.length === 0 ? (
                    <p className="text-[13.5px] text-muted-foreground">Aucune visite sur cette période.</p>
                  ) : (
                    <table className="w-full text-[13.5px]">
                      <thead>
                        <tr>
                          <th className={th}>Source</th>
                          <th className={cn(th, num)}>Visiteurs</th>
                          <th className={cn(th, num, "pl-4")}>Formulaires</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.sources.map((s) => (
                          <tr key={s.source} className="border-t">
                            <td className="py-2.5 pr-4 font-semibold break-all">{s.source}</td>
                            <td className={cn(num, "py-2.5 font-bold")}>{nf.format(s.visitors)}</td>
                            <td className={cn(num, "py-2.5 pl-4")}>{nf.format(s.signups)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground">
                    Pour distinguer tes publications, ajoute <code className="font-mono">?utm_source=instagram</code> à la fin du lien que tu partages.
                  </p>
                </Section>
              </div>
            </>
          )}

          <Section title="Dernières inscriptions" description={waitRes.error ? undefined : `${nf.format(waitRes.count ?? 0)} au total sur la liste d'attente.`}>
            {waitRes.error ? (
              <p className="text-[13.5px] text-muted-foreground">La liste n&apos;a pas pu être chargée.</p>
            ) : waiting.length === 0 ? (
              <p className="text-[13.5px] text-muted-foreground">Personne pour l&apos;instant.</p>
            ) : (
              <ul className="divide-y text-[13.5px]">
                {waiting.map((w) => (
                  <li key={w.email} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                    <span className="font-semibold break-all">{w.email}</span>
                    <span className="text-muted-foreground">
                      {formatDateTime(w.created_at)} · {w.invited_at ? "Invitée" : "En attente"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      )}
    </PageContainer>
  );
}
