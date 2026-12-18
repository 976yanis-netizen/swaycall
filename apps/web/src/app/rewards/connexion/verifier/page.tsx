import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { RewardsShell } from "@/components/rewards/shell";
import { confirmRewardsLogin } from "@/lib/actions/rewards";
import { SubmitButton } from "@/components/forms/form-bits";

export const metadata: Metadata = { title: "Connexion à Rewards", robots: { index: false, follow: false } };

/**
 * Page ouverte depuis l'e-mail. Le lien n'est consommé qu'au clic sur le bouton (POST) :
 * les antivirus de messagerie qui visitent les liens ne peuvent pas le griller.
 */
export default async function VerifyPage(props: PageProps<"/rewards/connexion/verifier">) {
  const { t } = await props.searchParams;
  const token = typeof t === "string" ? t : "";
  return (
    <RewardsShell
      crumbs={[
        { href: "/", label: "Accueil" },
        { href: "/rewards", label: "Rewards" },
        { href: "/rewards/connexion/verifier", label: "Connexion" },
      ]}
      hero={
        <>
          <h1>Ton espace t&apos;attend.</h1>
          <p>Confirme pour ouvrir ton espace Rewards sur ce navigateur.</p>
        </>
      }
    >
      <form action={confirmRewardsLogin} className="mk-panel mx-auto grid max-w-[520px] justify-items-center gap-4 text-center">
        <input type="hidden" name="t" value={token} />
        <p className="text-[15px] text-muted-foreground">Tu resteras connecté 30 jours sur ce navigateur.</p>
        <SubmitButton size="lg" className="h-12 rounded-full px-6 font-semibold" pendingLabel="Ouverture…">
          Ouvrir mon espace Rewards
          <ArrowRight className="size-4" />
        </SubmitButton>
      </form>
    </RewardsShell>
  );
}
