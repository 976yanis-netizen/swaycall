import type { Metadata } from "next";
import Link from "next/link";
import { Clock, FileSignature, Gauge, HandCoins, LineChart, Percent, PhoneCall, ShieldAlert, Target } from "lucide-react";
import type { CallOutcome } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { logError } from "@/lib/server/log";
import { PageContainer, PageHeader } from "@/components/app/page";
import { FutureFeatures } from "@/components/app/future-features";
import { formatDuration } from "@/lib/format";
import { SALES_WINDOW_DAYS, computeSales, formatEuros, formatPercent } from "../accueil/home-rules";

export const metadata: Metadata = { title: "Performances" };

function Stat({ icon: Icon, label, value, note }: { icon: typeof PhoneCall; label: string; value: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-xs">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
        <Icon className="size-4" /> {label}
      </div>
      <div className="mt-2 text-[30px] font-extrabold tracking-tight tabular-nums">{value}</div>
      {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Début de la fenêtre des résultats commerciaux, calculé à chaque requête. */
const windowStart = () => new Date(Date.now() - SALES_WINDOW_DAYS * 86_400_000).toISOString();

export default async function PerformancesPage() {
  const { supabase, workspaceId } = await requireAppContext();
  const since = windowStart();
  const [callsRes, outcomesRes, pendingRes] = await Promise.all([
    // Mêmes critères que l'accueil : appels réels terminés, sur la fenêtre des résultats. Les démonstrations ne comptent pas.
    supabase
      .from("calls")
      .select("duration_seconds")
      .eq("workspace_id", workspaceId)
      .eq("status", "completed")
      .eq("transcription_mode", "openai")
      .gte("started_at", since)
      .limit(2000),
    supabase
      .from("calls")
      .select("outcome, outcome_amount")
      .eq("workspace_id", workspaceId)
      .eq("transcription_mode", "openai")
      .not("outcome", "is", null)
      .gte("started_at", since)
      .limit(5000),
    supabase
      .from("calls")
      .select("id", { count: "exact" })
      .eq("workspace_id", workspaceId)
      .eq("transcription_mode", "openai")
      .eq("status", "completed")
      .is("outcome", null)
      .gte("started_at", since)
      .order("started_at", { ascending: false })
      .limit(1),
  ]);
  if (callsRes.error) logError("performances.appels", callsRes.error);
  if (outcomesRes.error || pendingRes.error) logError("performances.ventes", outcomesRes.error ?? pendingRes.error);

  const calls = callsRes.data ?? [];
  const count = calls.length;
  const seconds = calls.reduce((s, c) => s + (c.duration_seconds ?? 0), 0);
  const salesError = Boolean(outcomesRes.error || pendingRes.error);
  const stats = computeSales((outcomesRes.data ?? []) as { outcome: CallOutcome; outcome_amount: number | null }[]);
  const pending = pendingRes.count ?? 0;
  const firstPending = pendingRes.data?.[0]?.id;
  const decided = stats.won + stats.lost;

  return (
    <PageContainer>
      <PageHeader
        title="Performances"
        description="Suis tes résultats commerciaux et ton activité au fil de tes rendez-vous."
      />

      <h2 className="mb-1 text-[21px] font-bold tracking-[-0.025em]">Résultats commerciaux</h2>
      <p className="mb-4 text-[14px] text-muted-foreground">
        {SALES_WINDOW_DAYS} derniers jours, d&apos;après les résultats que tu renseignes sur tes rendez-vous réels.
      </p>
      {salesError ? (
        <p className="mb-10 rounded-2xl border bg-card p-5 text-[14px] text-muted-foreground">Tes résultats n&apos;ont pas pu être chargés. Recharge la page dans un instant.</p>
      ) : stats.recorded === 0 ? (
        <div className="mb-10 rounded-2xl border bg-card p-5 shadow-xs">
          <p className="text-[15px] font-bold">Aucun résultat renseigné pour le moment</p>
          <p className="mt-1 max-w-2xl text-[14px] text-muted-foreground">
            Après chaque rendez-vous, indique s&apos;il a abouti à un contrat signé, une opportunité en cours, une relance ou une opportunité perdue : ton chiffre
            d&apos;affaires signé et ton taux de closing se calculeront automatiquement.
          </p>
          {firstPending && (
            <Link href={`/appels/${firstPending}`} className="mt-3 inline-flex text-[14px] font-semibold text-primary hover:underline">
              Renseigner {pending > 1 ? `mes ${pending} rendez-vous` : "mon dernier rendez-vous"}
            </Link>
          )}
        </div>
      ) : (
        <section className="mb-10 grid gap-4 @lg:grid-cols-3">
          <Stat
            icon={HandCoins}
            label="CA signé"
            value={formatEuros(stats.amount)}
            note={stats.wonWithoutAmount > 0 ? `${stats.wonWithoutAmount} contrat${stats.wonWithoutAmount > 1 ? "s" : ""} signé${stats.wonWithoutAmount > 1 ? "s" : ""} sans montant` : "Somme des montants renseignés"}
          />
          <Stat icon={FileSignature} label="Contrats signés" value={stats.won} note={`${stats.open} opportunité${stats.open > 1 ? "s" : ""} encore ouverte${stats.open > 1 ? "s" : ""}`} />
          <Stat
            icon={Percent}
            label="Taux de closing"
            value={stats.closingRate === null ? <span className="text-[15px] font-semibold text-muted-foreground">Pas encore calculable</span> : formatPercent(stats.closingRate)}
            note={
              stats.closingRate === null
                ? "Il faut au moins une opportunité conclue (signée ou perdue)."
                : `Contrats signés ÷ opportunités conclues (${decided}). Les opportunités en cours ne comptent pas comme perdues.`
            }
          />
          {pending > 0 && firstPending && (
            <p className="text-[13px] text-muted-foreground @lg:col-span-3">
              {pending} rendez-vous sans résultat.{" "}
              <Link href={`/appels/${firstPending}`} className="font-semibold text-primary hover:underline">
                Les renseigner
              </Link>
            </p>
          )}
        </section>
      )}

      <h2 className="mb-1 text-[21px] font-bold tracking-[-0.025em]">Activité</h2>
      <p className="mb-4 text-[14px] text-muted-foreground">{SALES_WINDOW_DAYS} derniers jours, hors démonstrations.</p>
      <section className="mb-10 grid gap-4 @lg:grid-cols-2">
        <Stat icon={PhoneCall} label="Appels réalisés" value={callsRes.error ? "Non chargé" : count} />
        <Stat icon={Clock} label="Temps passé en rendez-vous" value={callsRes.error ? "Non chargé" : count ? formatDuration(seconds) : "0 min"} />
      </section>
      <FutureFeatures
        title="Des analyses plus détaillées"
        description="Elles s'appuieront sur tes vrais rendez-vous. Rien n'est encore analysé."
        items={[
          { icon: LineChart, title: "Évolution de tes performances", description: "Ta progression semaine après semaine." },
          { icon: ShieldAlert, title: "Objections les plus fréquentes", description: "Celles que tu rencontres le plus, et comment tu y réponds." },
          { icon: Target, title: "Opportunités commerciales", description: "Les signaux d'achat repérés dans tes appels." },
          { icon: Gauge, title: "Indicateurs de progression", description: "Découverte, gestion des objections, closing." },
        ]}
      />
    </PageContainer>
  );
}
