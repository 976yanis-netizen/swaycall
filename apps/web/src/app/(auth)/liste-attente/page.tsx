import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "../auth-heading";
import { WaitlistForm } from "../waitlist-form";
import { SiteMeasure } from "@/components/measure/site-measure";

export const metadata: Metadata = {
  robots: { index: true, follow: true },
  title: "Rejoindre la liste d'attente",
  alternates: { canonical: "/liste-attente" },
  description: "Demande ton accès à la bêta privée de SwayCall pour préparer et mener tes rendez-vous Google Meet.",
};

export default function WaitlistPage() {
  return (
    <div className="sc-fade-up" data-zone="Page d'inscription">
      <SiteMeasure path="/liste-attente" />
      <AuthHeading badge="Liste d'attente" title="Rejoins la liste d'attente">
        Prépare tes rendez-vous et retrouve tes arguments en pleine visio. On t&apos;écrit dès que ton accès à la bêta est prêt.
      </AuthHeading>
      <div className="mt-8">
        <WaitlistForm />
      </div>
      <p className="mt-4 text-center text-[13px] leading-relaxed text-muted-foreground">
        Ton adresse sert uniquement à te prévenir de l&apos;ouverture de ton accès.
      </p>
      <p className="mt-6 text-center text-[13px] leading-relaxed text-muted-foreground">
        Tu as déjà reçu une invitation ?{" "}
        <Link href="/inscription" className="font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          Active ton accès
        </Link>
      </p>
    </div>
  );
}
