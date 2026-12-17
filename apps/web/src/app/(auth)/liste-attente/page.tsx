import type { Metadata } from "next";
import Link from "next/link";
import { PublicAnalytics } from "@/components/analytics/public-analytics";
import { AuthHeading } from "../auth-heading";
import { WaitlistForm } from "../waitlist-form";

export const metadata: Metadata = { title: "Rejoindre la liste d'attente" };

export default function WaitlistPage() {
  return (
    <div data-zone="liste_attente" className="sc-fade-up">
      <PublicAnalytics />
      <AuthHeading badge="Liste d'attente" title="Rejoins la liste d'attente">
        SwayCall ouvre ses accès progressivement. Laisse ton adresse : on t&apos;écrit dès qu&apos;une place se libère pour toi.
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
