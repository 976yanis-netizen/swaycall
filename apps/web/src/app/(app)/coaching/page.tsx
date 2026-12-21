import type { Metadata } from "next";
import { AlertTriangle, Award, Compass, Handshake, Lightbulb, MessagesSquare, TrendingUp, Wrench } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page";
import { FutureFeatures } from "@/components/app/future-features";

export const metadata: Metadata = { title: "Coaching" };

export default function CoachingPage() {
  return (
    <PageContainer>
      <PageHeader title="Coaching" description="Après tes rendez-vous, SwayCall deviendra ton coach commercial." />
      <Example />
      <FutureFeatures
        title="Ce que ton coach regardera"
        description="Le coaching est en cours de conception : rien n'est encore analysé."
        items={[
          { icon: Award, title: "Points forts", description: "Ce que tu réussis le mieux en rendez-vous." },
          { icon: Wrench, title: "Axes d'amélioration", description: "Les points à travailler en priorité." },
          { icon: Compass, title: "Qualité de la découverte", description: "Tes questions et ta compréhension du besoin." },
          { icon: MessagesSquare, title: "Gestion des objections", description: "Ta manière de répondre aux objections." },
          { icon: Handshake, title: "Qualité du closing", description: "Ta capacité à obtenir un engagement." },
          { icon: AlertTriangle, title: "Erreurs récurrentes", description: "Les habitudes qui te coûtent des ventes." },
          { icon: Lightbulb, title: "Recommandations", description: "Des conseils concrets, adaptés à ton activité." },
          { icon: TrendingUp, title: "Progression", description: "Ton évolution au fil des rendez-vous." },
        ]}
      />
    </PageContainer>
  );
}

/** Exemple fictif d'un conseil : il montre le principe, sans lien avec les appels de l'utilisateur. */
function Example() {
  return (
    <figure className="mb-6 grid items-center gap-6 rounded-2xl border border-brand-200/70 bg-brand-50/60 p-6 @3xl:grid-cols-2 @3xl:gap-10 @3xl:p-8">
      <figcaption>
        <p className="text-[21px] font-bold tracking-[-0.025em]">Un moment de ton appel, un conseil pour le suivant.</p>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">
          Exemple illustratif : cet échange est inventé, il ne vient pas de tes rendez-vous.
        </p>
      </figcaption>
      <div className="grid gap-3">
        <div className="rounded-xl border bg-card px-5 py-4">
          <p className="text-[13px] font-semibold text-muted-foreground">Toi, pendant l&apos;appel</p>
          <p className="mt-1 text-[16px] font-semibold">« Je peux vous faire 10 % de remise. »</p>
        </div>
        <div className="rounded-xl bg-brand-900 px-5 py-4 text-white">
          <p className="text-[13px] font-semibold text-brand-200">Conseil pour le prochain appel</p>
          <p className="mt-1 text-[16px] font-semibold">Reformule son besoin avant de parler prix.</p>
        </div>
      </div>
    </figure>
  );
}
