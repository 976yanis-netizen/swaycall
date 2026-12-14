import type { Metadata } from "next";
import { BarChart3, Clock, Gauge, LineChart, PhoneCall, ShieldAlert, Target } from "lucide-react";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader, SoonBadge } from "@/components/app/page";
import { FuturePreview } from "@/components/app/future-preview";
import { formatDuration } from "@/lib/format";

export const metadata: Metadata = { title: "Performances" };

export default async function PerformancesPage() {
  const { supabase } = await requireAppContext();
  const { data: calls } = await supabase.from("calls").select("duration_seconds, status").neq("status", "live");
  const count = calls?.length ?? 0;
  const seconds = (calls ?? []).reduce((s, c) => s + (c.duration_seconds ?? 0), 0);

  return (
    <PageContainer>
      <PageHeader
        title="Performances"
        description="Suis ta progression commerciale au fil de tes rendez-vous."
        eyebrow={<SoonBadge>Analyses bientôt disponibles</SoonBadge>}
      />
      <section className="mb-8 grid gap-4 @lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
            <PhoneCall className="size-4" /> Appels réalisés
          </div>
          <p className="mt-2 text-[30px] font-extrabold tracking-tight tabular-nums">{count}</p>
          <p className="text-[12.5px] text-muted-foreground">Donnée réelle, issue de ton historique</p>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
            <Clock className="size-4" /> Temps passé en rendez-vous
          </div>
          <p className="mt-2 text-[30px] font-extrabold tracking-tight tabular-nums">{count ? formatDuration(seconds) : "0 min"}</p>
          <p className="text-[12.5px] text-muted-foreground">Donnée réelle, issue de ton historique</p>
        </div>
      </section>
      <h2 className="mb-3 text-[15px] font-bold">À venir</h2>
      <div className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
        <FuturePreview icon={LineChart} title="Évolution de tes performances" description="Ta progression semaine après semaine." variant="line" />
        <FuturePreview icon={ShieldAlert} title="Objections les plus fréquentes" description="Les objections que tu rencontres le plus, et comment tu y réponds." variant="list" />
        <FuturePreview icon={Target} title="Opportunités commerciales" description="Les signaux d'achat et opportunités détectés dans tes appels." variant="bars" />
        <FuturePreview icon={Gauge} title="Indicateurs de progression" description="Découverte, gestion des objections, closing." variant="ring" />
        <FuturePreview icon={BarChart3} title="Statistiques globales" description="Une vue d'ensemble de ton activité commerciale." variant="bars" />
      </div>
    </PageContainer>
  );
}
