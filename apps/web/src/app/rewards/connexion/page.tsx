import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRewardsMember } from "@/lib/server/rewards/core";
import { RewardsShell } from "@/components/rewards/shell";
import { LoginForm } from "@/components/rewards/forms";
import { FormAlert } from "@/components/forms/form-bits";

export const metadata: Metadata = { title: "Connexion à Rewards", robots: { index: false, follow: true }, alternates: { canonical: "/rewards/connexion" } };

export default async function RewardsLoginPage(props: PageProps<"/rewards/connexion">) {
  if (await getRewardsMember()) redirect("/rewards/espace");
  const { lien } = await props.searchParams;
  return (
    <RewardsShell
      crumbs={[
        { href: "/", label: "Accueil" },
        { href: "/rewards", label: "Rewards" },
        { href: "/rewards/connexion", label: "Connexion" },
      ]}
      hero={
        <>
          <h1>Ouvre ton espace Rewards.</h1>
          <p>Pas de mot de passe : on t&apos;envoie un lien de connexion, valable 15 minutes.</p>
        </>
      }
    >
      <div className="mk-panel mx-auto max-w-[520px]">
        {lien === "expire" && (
          <div className="mb-4">
            <FormAlert>Ce lien a expiré ou a déjà servi. Demande un nouveau lien ci-dessous.</FormAlert>
          </div>
        )}
        <LoginForm />
        <p className="mt-5 text-center text-[13px] text-muted-foreground">
          Pas encore membre ?{" "}
          <Link href="/rewards#rejoindre" className="font-semibold text-foreground underline underline-offset-4">
            Rejoins le programme
          </Link>
        </p>
      </div>
    </RewardsShell>
  );
}
