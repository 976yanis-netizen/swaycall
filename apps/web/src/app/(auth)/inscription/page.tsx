import type { Metadata } from "next";
import Link from "next/link";
import { publicEnv } from "@/lib/env";
import { AuthHeading } from "../auth-heading";
import { Divider, GoogleButton } from "../google-button";
import { EmailRequestForm } from "../email-request-form";
import { requestInvitation } from "../actions";

export const metadata: Metadata = { title: "Activer mon accès" };

export default function SignupPage() {
  return (
    <div className="sc-fade-up">
      <AuthHeading badge="Bêta privée" title="Active ton accès">
        SwayCall est accessible sur invitation. Utilise l&apos;adresse à laquelle tu as été invité·e.
      </AuthHeading>
      {publicEnv.googleAuthEnabled && (
        <>
          <div className="mt-8">
            <GoogleButton label="S'inscrire avec Google" />
          </div>
          <Divider label="ou avec ton email" />
        </>
      )}
      <div className={publicEnv.googleAuthEnabled ? "" : "mt-8"}>
        <EmailRequestForm action={requestInvitation} submitLabel="Recevoir mon lien d'activation" />
      </div>
      <p className="mt-4 text-center text-[13px] leading-relaxed text-muted-foreground">
        Tu recevras un lien sécurisé pour confirmer ton adresse et choisir ton mot de passe.
      </p>
      <p className="mt-6 text-center text-[13px] leading-relaxed text-muted-foreground">
        Pas encore invité·e ?{" "}
        <Link href="/liste-attente" className="font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
          Rejoins la liste d&apos;attente
        </Link>
      </p>
    </div>
  );
}
