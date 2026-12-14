import type { Metadata } from "next";
import { AuthHeading } from "../auth-heading";
import { PasswordForm } from "../password-form";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default function ResetPasswordPage() {
  return (
    <div className="sc-fade-up">
      <AuthHeading title="Choisis un nouveau mot de passe">Tu seras connecté·e automatiquement ensuite.</AuthHeading>
      <div className="mt-8">
        <PasswordForm next="/accueil" submitLabel="Enregistrer mon mot de passe" />
      </div>
    </div>
  );
}
