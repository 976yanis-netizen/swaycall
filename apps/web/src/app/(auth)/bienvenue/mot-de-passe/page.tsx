import type { Metadata } from "next";
import { PasswordForm } from "../../password-form";

export const metadata: Metadata = { title: "Bienvenue" };

export default function WelcomePasswordPage() {
  return (
    <div className="sc-fade-up">
      <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-brand-700 uppercase">
        Adresse confirmée
      </span>
      <h1 className="mt-4 text-[28px] font-extrabold tracking-[-0.03em]">Bienvenue sur SwayCall</h1>
      <p className="mt-2 mb-8 text-[15px] leading-relaxed text-muted-foreground">
        Dernière étape : choisis ton mot de passe. Ensuite, on configure ton copilote en deux minutes.
      </p>
      <PasswordForm next="/onboarding" submitLabel="Créer mon compte" />
    </div>
  );
}
