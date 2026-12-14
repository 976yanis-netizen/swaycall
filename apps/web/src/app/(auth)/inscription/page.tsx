import type { Metadata } from "next";
import Link from "next/link";
import { publicEnv } from "@/lib/env";
import { Divider, GoogleButton } from "../google-button";
import { EmailRequestForm } from "../email-request-form";
import { requestInvitation } from "../actions";

export const metadata: Metadata = { title: "Rejoindre la bêta" };

export default function SignupPage() {
  return (
    <div className="sc-fade-up">
      <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-brand-700 uppercase">
        Bêta privée
      </span>
      <h1 className="mt-4 text-[28px] font-extrabold tracking-[-0.03em]">Active ton accès</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
        SwayCall est accessible sur invitation. Utilise l&apos;adresse à laquelle tu as été invité·e.
      </p>
      {publicEnv.googleAuthEnabled && (
        <>
          <div className="mt-8">
            <GoogleButton label="S'inscrire avec Google" />
          </div>
          <Divider />
        </>
      )}
      <div className={publicEnv.googleAuthEnabled ? "" : "mt-8"}>
        <EmailRequestForm action={requestInvitation} submitLabel="Recevoir mon lien d'activation" />
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
        Tu recevras un lien sécurisé pour confirmer ton adresse et choisir ton mot de passe.
      </p>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="font-semibold text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
