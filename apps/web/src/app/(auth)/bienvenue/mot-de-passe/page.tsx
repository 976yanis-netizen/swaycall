import type { Metadata } from "next";
import { AuthHeading } from "../../auth-heading";
import { EmailLinkSession } from "../../email-link-session";
import { PasswordForm } from "../../password-form";

export const metadata: Metadata = { title: "Bienvenue" };

export default function WelcomePasswordPage() {
  return (
    <div className="sc-fade-up">
      <AuthHeading badge="Adresse confirmée" title="Bienvenue sur SwayCall">
        Dernière étape : choisis ton mot de passe. Ensuite, on configure ton copilote en deux minutes.
      </AuthHeading>
      <div className="mt-8">
        <EmailLinkSession />
        <PasswordForm next="/onboarding" submitLabel="Créer mon compte" />
      </div>
    </div>
  );
}
