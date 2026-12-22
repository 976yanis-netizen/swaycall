import type { Metadata } from "next";
import { PageContainer, PageHeader, Section } from "@/components/app/page";
import { TourLaunchButton } from "@/components/product-tour/tour-launch-button";
import { FeedbackForm } from "./feedback-form";

export const metadata: Metadata = { title: "Aide et feedback" };

const FAQ = [
  {
    q: "Comment démarrer mon copilote pendant un appel ?",
    a: "Installe l'extension Chrome et connecte-la à ton compte. Pendant ton appel Google Meet, clique sur l'icône SwayCall puis sur « Démarrer ». Rien n'est capté avant cette action.",
  },
  {
    q: "Mes interlocuteurs doivent-ils être prévenus ?",
    a: "Oui. Avant toute capture, informe les participants et obtiens leur accord. Le processus définitif d'information et de consentement sera intégré avant le lancement public.",
  },
  {
    q: "SwayCall enregistre-t-il le son de mes appels ?",
    a: "Non. L'audio est transcrit en direct puis oublié. Seules la transcription et les suggestions sont enregistrées dans ton espace, visibles uniquement par toi.",
  },
  {
    q: "Pourquoi certaines suggestions sont-elles marquées « simulées » ?",
    a: "Pendant la bêta, un moteur de démonstration permet de tester l'expérience en temps réel. Il reconnaît quelques situations courantes mais ne comprend pas réellement la conversation.",
  },
  {
    q: "Que signifie le statut d'une source dans ma base de connaissances ?",
    a: "« Enregistrée » : la source est conservée en sécurité mais pas encore analysée par l'IA. « Traitée par l'IA » : son contenu est exploité par ton copilote. Le traitement automatique arrive prochainement.",
  },
  {
    q: "Comment déconnecter l'extension ?",
    a: "Depuis Paramètres, section Extension Chrome, clique sur « Révoquer ». Tu peux aussi te déconnecter directement depuis l'extension.",
  },
];

export default function HelpPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Aide et feedback"
        description="Une question, une idée, un problème ? Tes retours façonnent SwayCall pendant la bêta."
        actions={<TourLaunchButton />}
      />
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_400px]">
        <Section title="Questions fréquentes">
          <div className="divide-y">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-3 first:pt-0 last:pb-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md text-[14px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {f.q}
                  <span className="text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
        <Section title="Envoyer un retour" description="Ton message est transmis directement à l'équipe.">
          <FeedbackForm />
        </Section>
      </div>
    </PageContainer>
  );
}
