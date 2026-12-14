import type { Metadata } from "next";
import { AlertTriangle, Award, Compass, Handshake, MessagesSquare, Sparkles, TrendingUp, Wrench } from "lucide-react";
import { PageContainer, PageHeader, SoonBadge } from "@/components/app/page";
import { FuturePreview } from "@/components/app/future-preview";
import { CopilotOrb } from "@/components/brand/copilot-orb";

export const metadata: Metadata = { title: "Coaching" };

export default function CoachingPage() {
  return (
    <PageContainer>
      <PageHeader title="Coaching" description="Après tes rendez-vous, SwayCall deviendra ton coach commercial." eyebrow={<SoonBadge />} />
      <section className="mb-8 flex flex-col items-center gap-6 rounded-3xl border bg-card p-8 text-center shadow-xs sm:flex-row sm:text-left">
        <CopilotOrb size={88} state="idle" />
        <div>
          <h2 className="text-[19px] font-extrabold tracking-tight">Mieux répondre aujourd&apos;hui. Mieux vendre demain.</h2>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
            Le coaching analysera tes conversations pour identifier tes points forts, les opportunités manquées et des recommandations personnalisées.
            Cette fonctionnalité est en cours de conception : rien n&apos;est encore analysé.
          </p>
        </div>
      </section>
      <div className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-4">
        <FuturePreview icon={Award} title="Points forts" description="Ce que tu réussis le mieux en rendez-vous." variant="list" />
        <FuturePreview icon={Wrench} title="Axes d'amélioration" description="Les points à travailler en priorité." variant="list" />
        <FuturePreview icon={AlertTriangle} title="Erreurs récurrentes" description="Les habitudes qui te coûtent des ventes." variant="list" />
        <FuturePreview icon={Sparkles} title="Recommandations" description="Des conseils concrets, adaptés à ton activité." variant="list" />
        <FuturePreview icon={Compass} title="Qualité de la découverte" description="Tes questions et ta compréhension du besoin." variant="ring" />
        <FuturePreview icon={MessagesSquare} title="Gestion des objections" description="Ta manière de traiter les objections." variant="ring" />
        <FuturePreview icon={Handshake} title="Qualité du closing" description="Ta capacité à obtenir un engagement." variant="ring" />
        <FuturePreview icon={TrendingUp} title="Progression" description="Ton évolution au fil des rendez-vous." variant="line" />
      </div>
    </PageContainer>
  );
}
